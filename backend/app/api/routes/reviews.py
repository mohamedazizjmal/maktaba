from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from uuid import UUID
from app.db.database import get_db
from app.models.activity import Activity
from app.models.review import Review
from app.models.book import Book
from app.models.user import User
from app.schemas.review import ReviewCreate, ReviewUpdate, ReviewResponse
from app.core.dependencies import get_current_user
from app.api.routes.social import log_activity
from app.services.review_service import refresh_rating

router = APIRouter(prefix="/reviews", tags=["Reviews"])


def review_dict(review: Review, username: str, book_title: str):
    return {
        "id": review.id,
        "user_id": review.user_id,
        "book_id": review.book_id,
        "rating": review.rating,
        "content": review.content,
        "contains_spoiler": bool(review.contains_spoiler),
        "created_at": review.created_at,
        "username": username,
        "book_title": book_title,
    }


def list_reviews(db: Session, *where):
    rows = db.query(Review, User.username, Book.title).join(User, User.id == Review.user_id).join(
        Book, Book.id == Review.book_id
    ).filter(*where).order_by(Review.created_at.desc())
    return [review_dict(*row) for row in rows]


@router.post("/", response_model=ReviewResponse)
def create_review(
    review_data: ReviewCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    book = db.query(Book).filter(Book.id == review_data.book_id).first()
    if not book:
        raise HTTPException(status_code=404, detail="Book not found")

    if db.query(Review).filter(Review.user_id == current_user.id, Review.book_id == book.id).first():
        raise HTTPException(status_code=400, detail="You already reviewed this book")

    review = Review(
        user_id=current_user.id,
        book_id=book.id,
        rating=review_data.rating,
        content=(review_data.content or "").strip() or None,
        contains_spoiler=review_data.contains_spoiler
    )
    db.add(review)
    refresh_rating(db, book.id)
    db.commit()
    db.refresh(review)

    log_activity(
        db=db,
        user_id=str(current_user.id),
        activity_type="wrote_review",
        book_id=str(book.id),
        book_title=book.title,
        book_cover=book.cover_url,
        extra_data={"rating": review_data.rating}
    )
    return review_dict(review, current_user.username, book.title)


@router.get("/book/{book_id}", response_model=List[ReviewResponse])
def get_book_reviews(book_id: UUID, db: Session = Depends(get_db)):
    return list_reviews(db, Review.book_id == book_id)


@router.get("/me", response_model=List[ReviewResponse])
def get_my_reviews(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    return list_reviews(db, Review.user_id == current_user.id)


def own_review(db: Session, review_id: UUID, user: User) -> Review:
    review = db.query(Review).filter(Review.id == review_id, Review.user_id == user.id).first()
    if not review:
        raise HTTPException(status_code=404, detail="Review not found")
    return review


@router.patch("/{review_id}", response_model=ReviewResponse)
def update_review(
    review_id: UUID,
    review_data: ReviewUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    review = own_review(db, review_id, current_user)
    if review_data.rating is not None:
        review.rating = review_data.rating
    if review_data.content is not None:
        review.content = review_data.content.strip() or None
    if review_data.contains_spoiler is not None:
        review.contains_spoiler = review_data.contains_spoiler
    refresh_rating(db, review.book_id)
    db.commit()
    db.refresh(review)

    book = db.query(Book).filter(Book.id == review.book_id).first()
    return review_dict(review, current_user.username, book.title if book else None)


@router.delete("/{review_id}")
def delete_review(
    review_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    review = own_review(db, review_id, current_user)
    book_id = review.book_id
    db.delete(review)
    # The feed should not announce a review that is gone
    db.query(Activity).filter(
        Activity.user_id == current_user.id,
        Activity.book_id == book_id,
        Activity.activity_type == "wrote_review",
    ).delete()
    refresh_rating(db, book_id)
    db.commit()
    return {"message": "Review deleted"}
