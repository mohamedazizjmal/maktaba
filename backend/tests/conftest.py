"""Tests run on a throwaway Postgres, never on the real database:

    docker run --rm -d --name maktaba-tests -p 55432:5432 -e POSTGRES_PASSWORD=test -e POSTGRES_DB=maktaba_test postgres:16
    pip install -r requirements.txt pytest
    pytest
"""
import os

URL = os.environ.get("TEST_DATABASE_URL", "postgresql://postgres:test@localhost:55432/maktaba_test")
assert URL.endswith("_test"), "Tests empty the database, so its name must end in _test"
os.environ.update(DATABASE_URL=URL, SECRET_KEY="only-for-tests", GROQ_API_KEY="none")

import itertools
import pytest
from fastapi.testclient import TestClient

from app.core import limits
from app.db.database import Base, SessionLocal, engine
from app.main import app
from app.models.book import Book
from app.services import book_service

_n = itertools.count(1)


@pytest.fixture(autouse=True)
def clean():
    with engine.begin() as c:
        for table in reversed(Base.metadata.sorted_tables):
            c.execute(table.delete())
    for limiter in (limits.failed_logins, limits.reset_emails, limits.all_reset_emails, limits.chat_minute, limits.chat_day):
        limiter.hits.clear()
    book_service._searches.clear()
    book_service._tried.clear()


@pytest.fixture(autouse=True)
def offline(monkeypatch):
    """No test reaches Open Library."""
    async def nothing(*args, **kwargs):
        return None
    monkeypatch.setattr(book_service, "_get", nothing)


@pytest.fixture
def db():
    session = SessionLocal()
    yield session
    session.close()


@pytest.fixture
def api():
    return TestClient(app)


class Reader:
    def __init__(self, name):
        self.name, self.http = name, TestClient(app)
        r = self.http.post("/api/auth/register", json={"email": f"{name}@example.com", "username": name, "password": "password1", "full_name": name.title()})
        assert r.status_code == 200, r.text
        self.id = r.json()["user"]["id"]
        self.http.headers["Authorization"] = f"Bearer {r.json()['access_token']}"

    def __getattr__(self, method):
        return lambda path, **kw: getattr(self.http, method)(f"/api{path}", **kw)


@pytest.fixture
def join():
    return Reader


@pytest.fixture
def book(db):
    def make(**kw):
        n = next(_n)
        b = Book(**{"title": f"Book {n}", "authors": [f"Author {n}"], "open_library_id": f"OL{n}W", **kw})
        db.add(b)
        db.commit()
        return str(b.id)
    return make
