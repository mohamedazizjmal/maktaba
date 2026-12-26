from sqlalchemy import func
from sqlalchemy.orm import Session

from app.models.book import Book
from app.models.review import Review


def refresh_rating(db: Session, book_id):
    """Work out a book's rating again from its reviews. The caller commits."""
    db.flush()
    average, count = db.query(func.avg(Review.rating), func.count(Review.id)).filter(Review.book_id == book_id).one()
    db.query(Book).filter(Book.id == book_id).update(
        {"average_rating": float(average or 0), "ratings_count": count}
    )
