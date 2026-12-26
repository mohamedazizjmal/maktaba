from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from pydantic import BaseModel, Field
from typing import Optional
from app.db.database import get_db
from app.models.challenge import Challenge
from app.models.user import User
from app.core.dependencies import get_current_user
from app.services.challenge_service import books_read_in
from datetime import datetime, timezone

router = APIRouter(prefix="/challenges", tags=["Challenges"])


class ChallengeCreate(BaseModel):
    goal: int = Field(..., ge=1, le=1000)
    year: Optional[int] = Field(None, ge=2000, le=2100)


def this_year():
    return datetime.now(timezone.utc).year


def score(challenge: Challenge, books_read: int):
    return {
        "goal": challenge.goal,
        "year": challenge.year,
        "books_read": books_read,
        "progress": min(100, int(books_read / max(challenge.goal, 1) * 100)),
        "completed": books_read >= challenge.goal,
    }


@router.post("/")
def create_challenge(
    data: ChallengeCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    year = data.year or this_year()
    challenge = db.query(Challenge).filter(
        Challenge.user_id == current_user.id,
        Challenge.year == year
    ).first()
    if not challenge:
        challenge = Challenge(user_id=current_user.id, year=year)
        db.add(challenge)
    challenge.goal = data.goal
    db.commit()
    db.refresh(challenge)
    return challenge


@router.get("/me")
def get_my_challenge(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    year = this_year()
    challenge = db.query(Challenge).filter(
        Challenge.user_id == current_user.id,
        Challenge.year == year
    ).first()
    if not challenge:
        return None
    read = books_read_in(db, year, [current_user.id]).get(current_user.id, 0)
    return {"id": str(challenge.id), **score(challenge, read)}


@router.get("/leaderboard")
def get_leaderboard(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    year = this_year()
    rows = db.query(Challenge, User).join(User, User.id == Challenge.user_id).filter(Challenge.year == year).all()
    read = books_read_in(db, year, [u.id for _, u in rows])

    board = [{
        "user": {"id": str(u.id), "username": u.username, "full_name": u.full_name},
        **score(c, read.get(u.id, 0)),
    } for c, u in rows]
    board.sort(key=lambda x: (x["books_read"], x["progress"]), reverse=True)
    for i, entry in enumerate(board):
        entry["rank"] = i + 1
    return board[:50]
