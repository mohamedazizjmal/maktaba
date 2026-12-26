import re
import uuid

from fastapi import BackgroundTasks, HTTPException
from sqlalchemy import func, or_
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.limits import all_reset_emails, failed_logins, reset_emails
from app.core.security import (
    RESET_MINUTES, check_reset_token, create_reset_token, create_session, hash_password, reset_token_owner, verify_password,
)
from app.models.activity import Activity
from app.models.challenge import Challenge
from app.models.club import Club, ClubMember, ClubMessage
from app.models.follow import Follow
from app.models.notification import Notification
from app.models.review import Review
from app.models.shelf import Shelf
from app.models.user import User
from app.schemas.user import UserCreate
from app.services.email_service import email_ready, send_email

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
    token = create_session(user)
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


def request_reset(db: Session, email: str, tasks: BackgroundTasks):
    """Email a reset link. Callers get the same answer whether or not the account exists."""
    if not email_ready():
        raise HTTPException(status_code=503, detail="Password reset emails are not set up yet")
    email = email.strip().lower()
    all_reset_emails.check("all")
    try:
        reset_emails.check(email)
    except HTTPException:
        return
    reset_emails.add(email)

    user = db.query(User).filter(func.lower(User.email) == email).first()
    if not user:
        return
    all_reset_emails.add("all")
    # After the #, the token stays in the browser and out of server logs
    link = f"{settings.FRONTEND_URL.rstrip('/')}/reset#{create_reset_token(user)}"
    tasks.add_task(
        send_email, user.email, "Reset your Maktaba password",
        f"Hello {user.username},\n\n"
        f"Open this link to choose a new password. It works once, for {RESET_MINUTES} minutes:\n\n{link}\n\n"
        "If you didn't ask for this, ignore this email. Your password stays the same.\n\nMaktaba",
    )


def reset_password(db: Session, token: str, new: str) -> User:
    try:
        user = db.query(User).filter(User.id == uuid.UUID(str(reset_token_owner(token)))).first()
    except ValueError:
        user = None
    if not user or not check_reset_token(token, user):
        raise HTTPException(status_code=400, detail="This link has expired or was already used. Ask for a new one.")
    check_new_password(new)
    user.hashed_password = hash_password(new)
    db.commit()
    db.refresh(user)
    failed_logins.clear(user.email.lower())
    return user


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
