import re

from fastapi import HTTPException
from sqlalchemy import func, or_
from sqlalchemy.orm import Session

from app.core.limits import failed_logins
from app.core.security import hash_password, verify_password, create_access_token
from app.models.activity import Activity
from app.models.challenge import Challenge
from app.models.club import Club, ClubMember, ClubMessage
from app.models.follow import Follow
from app.models.notification import Notification
from app.models.review import Review
from app.models.shelf import Shelf
from app.models.user import User
from app.schemas.user import UserCreate

MIN_PASSWORD = 8


def check_new_password(password: str):
    if len(password) < MIN_PASSWORD:
        raise HTTPException(status_code=400, detail=f"Use at least {MIN_PASSWORD} characters for your password")
    if len(password) > 128:
        raise HTTPException(status_code=400, detail="Use at most 128 characters for your password")


def register_user(db: Session, user_data: UserCreate):
    email = user_data.email.strip().lower()
    username = user_data.username.strip()

    if not re.fullmatch(r"[\w.-]{3,30}", username):
        raise HTTPException(
            status_code=400,
            detail="Usernames have 3 to 30 letters, numbers, dots, dashes or underscores, without spaces",
        )
    check_new_password(user_data.password)

    if db.query(User).filter(func.lower(User.email) == email).first():
        raise HTTPException(status_code=400, detail="Email already registered")
    if db.query(User).filter(func.lower(User.username) == username.lower()).first():
        raise HTTPException(status_code=400, detail="Username already taken")

    user = User(
        email=email,
        username=username,
        hashed_password=hash_password(user_data.password),
        full_name=(user_data.full_name or "").strip()[:80] or None,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


def login_user(db: Session, email: str, password: str):
    email = email.strip().lower()
    failed_logins.check(email)
    user = db.query(User).filter(func.lower(User.email) == email).first()
    if not user or not verify_password(password, user.hashed_password):
        failed_logins.add(email)
        raise HTTPException(status_code=401, detail="Invalid email or password")
    failed_logins.clear(email)
    token = create_access_token({"sub": str(user.id)})
    return {"access_token": token, "token_type": "bearer", "user": user}


def confirm_password(user: User, password: str):
    """Ask for the password again before a sensitive change."""
    failed_logins.check(user.email)
    if not verify_password(password, user.hashed_password):
        failed_logins.add(user.email)
        # 400, not 401: the session itself is still good
        raise HTTPException(status_code=400, detail="That password is not correct")


def change_password(db: Session, user: User, current: str, new: str):
    confirm_password(user, current)
    check_new_password(new)
    user.hashed_password = hash_password(new)
    db.commit()


def delete_account(db: Session, user: User, password: str):
    """Remove the account and everything written under it."""
    from app.services.review_service import refresh_rating

    confirm_password(user, password)

    # A club with other members passes to whoever joined first
    for club in db.query(Club).filter(Club.owner_id == user.id).all():
        heir = db.query(ClubMember).filter(
            ClubMember.club_id == club.id, ClubMember.user_id != user.id
        ).order_by(ClubMember.joined_at).first()
        if heir:
            club.owner_id = heir.user_id
        else:
            db.query(ClubMessage).filter(ClubMessage.club_id == club.id).delete()
            db.query(ClubMember).filter(ClubMember.club_id == club.id).delete()
            db.flush()
            db.delete(club)
    db.flush()

    reviewed = [r.book_id for r in db.query(Review.book_id).filter(Review.user_id == user.id)]
    for model in (ClubMessage, ClubMember, Notification, Activity, Challenge, Review, Shelf):
        db.query(model).filter(model.user_id == user.id).delete()
    db.query(Follow).filter(or_(Follow.follower_id == user.id, Follow.following_id == user.id)).delete()
    for book_id in reviewed:
        refresh_rating(db, book_id)
    db.delete(user)
    db.commit()
