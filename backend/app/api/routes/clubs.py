from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import func
from sqlalchemy.orm import Session
from pydantic import BaseModel, Field, field_validator
from typing import List, Optional
from uuid import UUID
from app.db.database import get_db
from app.models.club import Club, ClubMember, ClubMessage
from app.models.user import User
from app.models.book import Book
from app.core.dependencies import get_current_user
from app.api.routes.notifications import create_notification

router = APIRouter(prefix="/clubs", tags=["Clubs"])


class ClubCreate(BaseModel):
    name: str = Field(..., max_length=80)
    description: Optional[str] = Field(None, max_length=1000)
    is_public: bool = True

    @field_validator("name")
    @classmethod
    def name_not_blank(cls, value):
        if not value.strip():
            raise ValueError("Give the club a name")
        return value.strip()


class ClubUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=1, max_length=80)
    description: Optional[str] = Field(None, max_length=1000)
    is_public: Optional[bool] = None
    current_book_id: Optional[UUID] = None


class MessageCreate(BaseModel):
    content: str = Field(..., max_length=2000)


def clubs_to_dicts(clubs: List[Club], db: Session, user_id) -> List[dict]:
    if not clubs:
        return []
    ids = [c.id for c in clubs]
    owners = {u.id: u for u in db.query(User).filter(User.id.in_({c.owner_id for c in clubs}))}
    books = {b.id: b for b in db.query(Book).filter(Book.id.in_({c.current_book_id for c in clubs if c.current_book_id}))}
    counts = dict(db.query(ClubMember.club_id, func.count(ClubMember.id)).filter(
        ClubMember.club_id.in_(ids)).group_by(ClubMember.club_id).all())
    joined = {m.club_id for m in db.query(ClubMember.club_id).filter(
        ClubMember.club_id.in_(ids), ClubMember.user_id == user_id)}

    result = []
    for club in clubs:
        owner, book = owners.get(club.owner_id), books.get(club.current_book_id)
        result.append({
            "id": str(club.id),
            "name": club.name,
            "description": club.description,
            "is_public": club.is_public,
            "owner": {"id": str(owner.id), "username": owner.username} if owner else None,
            "is_owner": club.owner_id == user_id,
            "members_count": counts.get(club.id, 0),
            "current_book": {"id": str(book.id), "title": book.title, "cover_url": book.cover_url} if book else None,
            "is_member": club.id in joined,
            "created_at": club.created_at,
        })
    return result


def find_club(db: Session, club_id: UUID) -> Club:
    club = db.query(Club).filter(Club.id == club_id).first()
    if not club:
        raise HTTPException(status_code=404, detail="Club not found")
    return club


def owned_club(db: Session, club_id: UUID, user: User) -> Club:
    club = find_club(db, club_id)
    if club.owner_id != user.id:
        raise HTTPException(status_code=403, detail="Only the club's owner can do that")
    return club


def membership(db: Session, club_id: UUID, user: User):
    return db.query(ClubMember).filter(ClubMember.club_id == club_id, ClubMember.user_id == user.id).first()


@router.post("/")
def create_club(
    data: ClubCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    club = Club(
        name=data.name,
        description=(data.description or "").strip() or None,
        owner_id=current_user.id,
        is_public=data.is_public
    )
    db.add(club)
    db.flush()
    db.add(ClubMember(club_id=club.id, user_id=current_user.id))
    db.commit()
    db.refresh(club)
    return clubs_to_dicts([club], db, current_user.id)[0]


@router.get("/")
def get_clubs(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    clubs = db.query(Club).filter(Club.is_public == True).order_by(Club.created_at.desc()).limit(100).all()
    return clubs_to_dicts(clubs, db, current_user.id)


@router.get("/me")
def get_my_clubs(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    clubs = db.query(Club).join(ClubMember, ClubMember.club_id == Club.id).filter(
        ClubMember.user_id == current_user.id
    ).order_by(ClubMember.joined_at.desc()).all()
    return clubs_to_dicts(clubs, db, current_user.id)


@router.post("/{club_id}/join")
def join_club(
    club_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Join, or leave when already a member. A private club is joined through its link."""
    club = find_club(db, club_id)
    existing = membership(db, club_id, current_user)

    if existing:
        if club.owner_id == current_user.id:
            raise HTTPException(status_code=400, detail="You run this club. Delete it instead of leaving it")
        db.delete(existing)
        db.commit()
        return {"message": "Left club", "is_member": False}

    db.add(ClubMember(club_id=club_id, user_id=current_user.id))
    db.commit()
    create_notification(
        db=db,
        user_id=str(club.owner_id),
        type="club_member",
        message=f"@{current_user.username} joined {club.name}",
        link="/clubs"
    )
    return {"message": "Joined club", "is_member": True}


@router.get("/{club_id}")
def get_club(
    club_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return clubs_to_dicts([find_club(db, club_id)], db, current_user.id)[0]


@router.patch("/{club_id}")
def update_club(
    club_id: UUID,
    data: ClubUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    club = owned_club(db, club_id, current_user)
    changes = data.model_dump(exclude_unset=True)
    if changes.get("current_book_id") and not db.query(Book).filter(Book.id == changes["current_book_id"]).first():
        raise HTTPException(status_code=404, detail="Book not found")
    if "name" in changes:
        changes["name"] = (changes["name"] or "").strip() or club.name
    if changes.get("is_public", True) is None:
        del changes["is_public"]
    for field, value in changes.items():
        setattr(club, field, value)
    db.commit()
    db.refresh(club)
    return clubs_to_dicts([club], db, current_user.id)[0]


@router.delete("/{club_id}")
def delete_club(
    club_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    club = owned_club(db, club_id, current_user)
    db.query(ClubMessage).filter(ClubMessage.club_id == club.id).delete()
    db.query(ClubMember).filter(ClubMember.club_id == club.id).delete()
    db.flush()
    db.delete(club)
    db.commit()
    return {"message": "Club deleted"}


@router.get("/{club_id}/messages")
def get_messages(
    club_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    find_club(db, club_id)
    if not membership(db, club_id, current_user):
        raise HTTPException(status_code=403, detail="Join the club to read its messages")

    # The newest 100, shown oldest first
    rows = db.query(ClubMessage, User).outerjoin(User, User.id == ClubMessage.user_id).filter(
        ClubMessage.club_id == club_id
    ).order_by(ClubMessage.created_at.desc()).limit(100).all()

    return [message_dict(msg, user) for msg, user in reversed(rows)]


def message_dict(msg: ClubMessage, user: User):
    return {
        "id": str(msg.id),
        "content": msg.content,
        "created_at": msg.created_at,
        "user": {"id": str(user.id), "username": user.username, "full_name": user.full_name} if user else None,
    }


@router.post("/{club_id}/messages")
def send_message(
    club_id: UUID,
    data: MessageCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    if not membership(db, club_id, current_user):
        raise HTTPException(status_code=403, detail="You must be a member to send messages")
    if not data.content.strip():
        raise HTTPException(status_code=400, detail="Write a message first")

    msg = ClubMessage(club_id=club_id, user_id=current_user.id, content=data.content.strip())
    db.add(msg)
    db.commit()
    db.refresh(msg)
    return message_dict(msg, current_user)
