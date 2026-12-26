from datetime import datetime, timezone

from sqlalchemy import func
from sqlalchemy.orm import Session

from app.models.shelf import Shelf, ShelfType


def books_read_in(db: Session, year: int, user_ids: list) -> dict:
    """How many books each reader put on Read during a year."""
    # A shelf entry last changes when the book is moved to Read
    finished = func.coalesce(Shelf.updated_at, Shelf.created_at)
    rows = db.query(Shelf.user_id, func.count(Shelf.id)).filter(
        Shelf.user_id.in_(user_ids),
        Shelf.shelf_type == ShelfType.read,
        finished >= datetime(year, 1, 1, tzinfo=timezone.utc),
        finished < datetime(year + 1, 1, 1, tzinfo=timezone.utc),
    ).group_by(Shelf.user_id)
    return dict(rows.all())
