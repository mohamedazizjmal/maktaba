from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from uuid import UUID
from app.db.database import get_db
from app.models.shelf import Shelf, ShelfType
from app.models.book import Book
from app.models.user import User
from app.schemas.shelf import ShelfCreate, ShelfUpdate, ShelfResponse
from app.core.dependencies import get_current_user
from app.api.routes.social import log_activity

router = APIRouter(prefix="/shelves", tags=["Shelves"])

ACTIVITY = {
    ShelfType.want_to_read: "added_to_shelf",
    ShelfType.reading: "started_reading",
    ShelfType.read: "finished_reading",
}


def shelf_dict(shelf: Shelf, book: Book):
    return {
        "id": shelf.id,
        "user_id": shelf.user_id,
        "book_id": shelf.book_id,
        "shelf_type": shelf.shelf_type,
        "progress_pages": shelf.progress_pages or 0,
        "notes": shelf.notes,
        "created_at": shelf.created_at,
        "book_title": book.title if book else None,
        "book_cover": book.cover_url if book else None,
        "book_authors": book.authors if book else None,
    }


def announce(db: Session, shelf: Shelf, book: Book):
    log_activity(
        db=db,
        user_id=str(shelf.user_id),
        activity_type=ACTIVITY[shelf.shelf_type],
        book_id=str(book.id),
        book_title=book.title,
        book_cover=book.cover_url,
    )


@router.post("/", response_model=ShelfResponse)
def add_to_shelf(
    shelf_data: ShelfCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    book = db.query(Book).filter(Book.id == shelf_data.book_id).first()
    if not book:
        raise HTTPException(status_code=404, detail="Book not found")

    shelf = db.query(Shelf).filter(
        Shelf.user_id == current_user.id,
        Shelf.book_id == shelf_data.book_id
    ).first()
    moved = not shelf or shelf.shelf_type != shelf_data.shelf_type

    if not shelf:
        shelf = Shelf(user_id=current_user.id, book_id=book.id, progress_pages=0)
        db.add(shelf)
    shelf.shelf_type = shelf_data.shelf_type
    # Moving a book keeps its page and notes unless new ones are sent
    if shelf_data.progress_pages is not None:
        shelf.progress_pages = shelf_data.progress_pages
    if shelf_data.notes is not None:
        shelf.notes = shelf_data.notes
    db.commit()
    db.refresh(shelf)

    if moved:
        announce(db, shelf, book)
    return shelf_dict(shelf, book)


@router.get("/", response_model=List[ShelfResponse])
def get_my_shelves(
    shelf_type: ShelfType = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    query = db.query(Shelf, Book).join(Book, Book.id == Shelf.book_id).filter(Shelf.user_id == current_user.id)
    if shelf_type:
        query = query.filter(Shelf.shelf_type == shelf_type)
    return [shelf_dict(s, b) for s, b in query.order_by(Shelf.created_at.desc())]


def own_shelf(db: Session, shelf_id: UUID, user: User) -> Shelf:
    shelf = db.query(Shelf).filter(Shelf.id == shelf_id, Shelf.user_id == user.id).first()
    if not shelf:
        raise HTTPException(status_code=404, detail="Shelf not found")
    return shelf


@router.patch("/{shelf_id}", response_model=ShelfResponse)
def update_shelf(
    shelf_id: UUID,
    shelf_data: ShelfUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    shelf = own_shelf(db, shelf_id, current_user)
    moved = shelf_data.shelf_type is not None and shelf_data.shelf_type != shelf.shelf_type

    if shelf_data.shelf_type is not None:
        shelf.shelf_type = shelf_data.shelf_type
    if shelf_data.progress_pages is not None:
        shelf.progress_pages = shelf_data.progress_pages
    if shelf_data.notes is not None:
        shelf.notes = shelf_data.notes
    db.commit()
    db.refresh(shelf)

    book = db.query(Book).filter(Book.id == shelf.book_id).first()
    if moved:
        announce(db, shelf, book)
    return shelf_dict(shelf, book)


@router.delete("/{shelf_id}")
def remove_from_shelf(
    shelf_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    db.delete(own_shelf(db, shelf_id, current_user))
    db.commit()
    return {"message": "Book removed from shelf"}
