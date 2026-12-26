from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import func, or_
from sqlalchemy.orm import Session
from uuid import UUID
import uuid
import json
from app.db.database import get_db
from app.models.follow import Follow
from app.models.activity import Activity
from app.models.user import User
from app.models.book import Book
from app.models.review import Review
from app.models.shelf import Shelf, ShelfType
from app.core.dependencies import get_current_user

router = APIRouter(prefix="/social", tags=["Social"])


@router.post("/follow/{user_id}")
def follow_user(
    user_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    from app.api.routes.notifications import create_notification

    if str(user_id) == str(current_user.id):
        raise HTTPException(status_code=400, detail="Cannot follow yourself")

    target = db.query(User).filter(User.id == user_id).first()
    if not target:
        raise HTTPException(status_code=404, detail="User not found")

    existing = db.query(Follow).filter(
        Follow.follower_id == current_user.id,
        Follow.following_id == user_id
    ).first()

    if existing:
        db.delete(existing)
        db.commit()
        return {"message": "Unfollowed", "following": False}

    follow = Follow(follower_id=current_user.id, following_id=user_id)
    db.add(follow)
    db.commit()

    # Notification
    create_notification(
        db=db,
        user_id=str(user_id),
        type="new_follower",
        message=f"@{current_user.username} started following you!",
        link=f"/reader/{current_user.username}"
    )

    return {"message": "Following", "following": True}


def reader(user: User, **extra):
    return {"id": str(user.id), "username": user.username, "full_name": user.full_name, **extra}


def followed_ids(db: Session, user: User) -> set:
    return {f.following_id for f in db.query(Follow.following_id).filter(Follow.follower_id == user.id)}


@router.get("/followers")
def get_followers(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    mine = followed_ids(db, current_user)
    rows = db.query(Follow, User).join(User, User.id == Follow.follower_id).filter(
        Follow.following_id == current_user.id
    ).order_by(Follow.created_at.desc())
    return [reader(u, created_at=f.created_at, is_following=u.id in mine) for f, u in rows]


@router.get("/following")
def get_following(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    rows = db.query(Follow, User).join(User, User.id == Follow.following_id).filter(
        Follow.follower_id == current_user.id
    ).order_by(Follow.created_at.desc())
    return [reader(u, created_at=f.created_at, is_following=True) for f, u in rows]


@router.get("/feed")
def get_feed(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Retourne le feed d'activité des gens que tu suis."""
    ids = followed_ids(db, current_user) | {current_user.id}
    rows = db.query(Activity, User).join(User, User.id == Activity.user_id).filter(
        Activity.user_id.in_(ids)
    ).order_by(Activity.created_at.desc()).limit(50)
    return [{
        "id": str(act.id),
        "user": reader(user),
        "activity_type": act.activity_type,
        "book_title": act.book_title,
        "book_cover": act.book_cover,
        "book_id": str(act.book_id) if act.book_id else None,
        "extra_data": json.loads(act.extra_data) if act.extra_data else None,
        "created_at": act.created_at,
    } for act, user in rows]


@router.get("/users/search")
def search_users(
    q: str = Query(..., min_length=1, max_length=80),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Recherche d'utilisateurs, par nom d'utilisateur ou nom complet."""
    q = q.strip().lstrip("@")
    if not q:
        return []
    users = db.query(User).filter(
        or_(User.username.icontains(q, autoescape=True), User.full_name.icontains(q, autoescape=True)),
        User.id != current_user.id,
    ).order_by(User.username).limit(20).all()
    mine = followed_ids(db, current_user)
    return [reader(u, is_following=u.id in mine) for u in users]


@router.get("/users/{username}")
def get_reader(
    username: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """A reader's page: what they read and review. Never their email."""
    user = db.query(User).filter(func.lower(User.username) == username.lower()).first()
    if not user:
        raise HTTPException(status_code=404, detail="Reader not found")

    shelves = db.query(Shelf, Book).join(Book, Book.id == Shelf.book_id).filter(
        Shelf.user_id == user.id
    ).order_by(func.coalesce(Shelf.updated_at, Shelf.created_at).desc()).all()
    reviews = db.query(Review, Book.title).join(Book, Book.id == Review.book_id).filter(
        Review.user_id == user.id
    ).order_by(Review.created_at.desc()).limit(20).all()

    def books(kind):
        return [{"id": str(b.id), "title": b.title, "authors": b.authors or [], "cover_url": b.cover_url}
                for s, b in shelves if s.shelf_type == kind][:20]

    return {
        **reader(user),
        "bio": user.bio,
        "joined": user.created_at,
        "is_me": user.id == current_user.id,
        "is_following": user.id in followed_ids(db, current_user),
        "followers_count": db.query(Follow).filter(Follow.following_id == user.id).count(),
        "following_count": db.query(Follow).filter(Follow.follower_id == user.id).count(),
        "counts": {t.value: sum(s.shelf_type == t for s, _ in shelves) for t in ShelfType},
        "reading": books(ShelfType.reading),
        "read": books(ShelfType.read),
        "reviews": [{
            "id": str(r.id), "book_id": str(r.book_id), "book_title": title, "rating": r.rating,
            "content": r.content, "contains_spoiler": bool(r.contains_spoiler), "created_at": r.created_at,
            "username": user.username,
        } for r, title in reviews],
    }


def log_activity(
    db: Session,
    user_id: str,
    activity_type: str,
    book_id: str = None,
    book_title: str = None,
    book_cover: str = None,
    extra_data: dict = None
):
    """Fonction utilitaire pour logger une activité."""
    try:
        activity = Activity(
            user_id=uuid.UUID(str(user_id)),
            activity_type=activity_type,
            book_id=uuid.UUID(str(book_id)) if book_id else None,
            book_title=book_title,
            book_cover=book_cover,
            extra_data=json.dumps(extra_data) if extra_data else None
        )
        db.add(activity)
        db.commit()
    except Exception as e:
        db.rollback()
        print(f"Activity log error: {e}")
