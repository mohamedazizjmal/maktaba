import asyncio
import logging
import re
import time
import uuid
from typing import List, Optional

import httpx
from sqlalchemy.orm import Session

from app.models.book import Book
from app.schemas.book import OpenLibraryBook

logger = logging.getLogger(__name__)

OPEN_LIBRARY_URL = "https://openlibrary.org"
HEADERS = {"User-Agent": "Maktaba/1.0"}

# Open Library's subjects are free text, so keep only the ones readers would call a genre
GENRES = [
    "Fantasy", "Science fiction", "Mystery", "Thriller", "Romance", "Horror", "Historical fiction",
    "Mythology", "Adventure", "Classics", "Dystopian", "Young adult", "Children's fiction", "Graphic novels",
    "Poetry", "Drama", "Short stories", "Humor", "Biography", "Memoir", "History", "Philosophy", "Psychology",
    "Religion", "Self-help", "Business", "Economics", "Politics", "Science", "Technology", "Travel", "Art",
    "Cooking", "Health", "Education", "True crime", "Literary fiction",
]
ALIASES = {
    "mystery fiction": "Mystery", "detective and mystery stories": "Mystery", "mystery and detective stories": "Mystery",
    "suspense": "Thriller", "suspense fiction": "Thriller", "thrillers": "Thriller", "fantasy fiction": "Fantasy",
    "love stories": "Romance", "romance fiction": "Romance", "horror stories": "Horror", "horror tales": "Horror",
    "horror fiction": "Horror", "adventure stories": "Adventure", "adventure fiction": "Adventure",
    "adventure and adventurers": "Adventure", "dystopias": "Dystopian", "young adult fiction": "Young adult",
    "self-help techniques": "Self-help", "self help": "Self-help", "classic literature": "Classics",
    "fiction, science fiction, general": "Science fiction", "fiction, fantasy, general": "Fantasy",
    "fiction, romance, general": "Romance", "fiction, thrillers, general": "Thriller", "literary": "Literary fiction",
    "autobiography": "Memoir", "comics & graphic novels": "Graphic novels",
}
_KNOWN = {g.lower(): g for g in GENRES} | ALIASES

_searches: dict = {}
SEARCH_SECONDS = 6 * 60 * 60
_tried: set = set()


def pick_genres(subjects: Optional[List[str]], limit: int = 4) -> List[str]:
    found = []
    for subject in subjects or []:
        genre = _KNOWN.get(subject.strip().lower())
        if genre and genre not in found:
            found.append(genre)
    return found[:limit]


def cover(cover_id) -> Optional[str]:
    # Open Library uses -1 for "no cover"
    return f"https://covers.openlibrary.org/b/id/{cover_id}-L.jpg" if cover_id and cover_id > 0 else None


async def _get(path: str, params: dict = None, timeout: float = 15.0) -> Optional[dict]:
    try:
        async with httpx.AsyncClient(timeout=timeout, headers=HEADERS, follow_redirects=True) as client:
            response = await client.get(f"{OPEN_LIBRARY_URL}{path}", params=params)
        return response.json() if response.status_code == 200 else None
    except Exception as e:
        logger.warning("Open Library did not answer %s: %s", path, type(e).__name__)
        return None


async def search_open_library(query: str, limit: int = 10) -> Optional[List[OpenLibraryBook]]:
    """Search Open Library. None means it did not answer, which is not the same as no results."""
    key = (query.strip().lower(), limit)
    hit = _searches.get(key)
    if hit and time.monotonic() - hit[0] < SEARCH_SECONDS:
        return hit[1]

    data = await _get("/search.json", {
        "q": query, "limit": limit, "fields": "key,title,author_name,cover_i,first_publish_year,isbn",
    }, timeout=30.0)
    if data is None:
        # Old results are better than none
        return hit[1] if hit else None

    books = [
        OpenLibraryBook(
            open_library_id=doc.get("key", "").replace("/works/", ""),
            title=doc.get("title", "Unknown"),
            authors=doc.get("author_name", []),
            cover_url=cover(doc.get("cover_i")),
            publish_year=doc.get("first_publish_year"),
            isbn=(doc.get("isbn") or [None])[0],
        )
        for doc in data.get("docs", [])
    ]
    if books:
        if len(_searches) >= 500:
            del _searches[min(_searches, key=lambda k: _searches[k][0])]
        _searches[key] = (time.monotonic(), books)
    return books


async def _author_names(work: dict) -> List[str]:
    keys = [a.get("author", {}).get("key") for a in work.get("authors", []) if isinstance(a.get("author"), dict)]
    found = await asyncio.gather(*[_get(f"{k}.json", timeout=5.0) for k in keys[:5] if k])
    return [a["name"] for a in found if a and a.get("name")]


async def fetch_book(ol_id: str) -> Optional[dict]:
    """Everything Open Library knows about a book, under our own column names."""
    if not re.fullmatch(r"OL\d+[WM]", ol_id):
        return None
    work, found = await asyncio.gather(
        _get(f"/works/{ol_id}.json"),
        _get("/search.json", {
            "q": f"key:/works/{ol_id}", "limit": 1,
            "fields": "key,title,author_name,cover_i,first_publish_year,number_of_pages_median,subject,isbn",
        }),
    )
    work = work or {}
    doc = next(iter((found or {}).get("docs", [])), {})
    title = work.get("title") or doc.get("title")
    if not title:
        return None

    description = work.get("description")
    if isinstance(description, dict):
        description = description.get("value")
    return {
        "title": title,
        "authors": doc.get("author_name") or await _author_names(work),
        "description": description,
        "cover_url": cover(next(iter(work.get("covers") or []), None)) or cover(doc.get("cover_i")),
        "genres": pick_genres((doc.get("subject") or []) + (work.get("subjects") or [])),
        "publish_year": doc.get("first_publish_year"),
        "page_count": doc.get("number_of_pages_median"),
        "isbn": (doc.get("isbn") or [None])[0],
    }


def is_complete(book: Book) -> bool:
    return bool(book.authors and book.publish_year and book.page_count and book.genres and book.description)


def fill_gaps(book: Book, details: dict) -> bool:
    """Add what is missing without touching what is already there."""
    changed = False
    for field, value in details.items():
        if value and not getattr(book, field):
            setattr(book, field, value)
            changed = True
    return changed


async def save_book(db: Session, ol_id: str) -> Optional[Book]:
    """The stored book for an Open Library id, adding it the first time."""
    book = db.query(Book).filter(Book.open_library_id == ol_id).first()
    if book and (is_complete(book) or ol_id in _tried):
        return book

    details = await fetch_book(ol_id)
    if book:
        if details:
            _tried.add(ol_id)
            if fill_gaps(book, details):
                db.commit()
                db.refresh(book)
        return book
    if not details:
        return None

    from sqlalchemy.exc import IntegrityError
    book = Book(open_library_id=ol_id, language=None, **details)
    db.add(book)
    try:
        db.commit()
    except IntegrityError:
        # Someone else saved it a moment ago
        db.rollback()
        return db.query(Book).filter(Book.open_library_id == ol_id).first()
    _tried.add(ol_id)
    db.refresh(book)
    return book


async def complete_book(ol_id: str):
    """Runs after a book page is served, so the next visit has the full details."""
    from app.db.database import SessionLocal
    if ol_id in _tried:
        return
    db = SessionLocal()
    try:
        await save_book(db, ol_id)
    except Exception:
        logger.exception("Could not complete %s", ol_id)
    finally:
        db.close()


def get_books_from_db(db: Session, skip: int = 0, limit: int = 20) -> List[Book]:
    return db.query(Book).order_by(Book.created_at.desc()).offset(skip).limit(limit).all()


def get_book_by_id(db: Session, book_id: str) -> Optional[Book]:
    try:
        return db.query(Book).filter(Book.id == uuid.UUID(book_id)).first()
    except ValueError:
        return None
