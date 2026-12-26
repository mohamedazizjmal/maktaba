from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from typing import List
from app.db.database import get_db
from app.schemas.book import BookResponse, OpenLibraryBook
from app.services import book_service

router = APIRouter(prefix="/books", tags=["Books"])


@router.get("/search", response_model=List[OpenLibraryBook])
async def search_books(
    q: str = Query(..., min_length=1, max_length=200),
    limit: int = Query(10, ge=1, le=50)
):
    results = await book_service.search_open_library(q, limit)
    if results is None:
        raise HTTPException(status_code=503, detail="Open Library is not answering. Try again in a moment.")
    if not results:
        raise HTTPException(status_code=404, detail="No books found")
    return results


@router.post("/save", response_model=BookResponse)
async def save_book(ol_id: str = Query(..., max_length=30), db: Session = Depends(get_db)):
    book = await book_service.save_book(db, ol_id)
    if not book:
        raise HTTPException(status_code=404, detail="Book not found on Open Library")
    return book


@router.get("/", response_model=List[BookResponse])
def get_books(
    skip: int = Query(0, ge=0),
    limit: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db)
):
    return book_service.get_books_from_db(db, skip, limit)


@router.get("/{book_id}", response_model=BookResponse)
def get_book(book_id: str, tasks: BackgroundTasks, db: Session = Depends(get_db)):
    book = book_service.get_book_by_id(db, book_id)
    if not book:
        raise HTTPException(status_code=404, detail="Book not found")
    if book.open_library_id and not book_service.is_complete(book):
        tasks.add_task(book_service.complete_book, book.open_library_id)
    return book
