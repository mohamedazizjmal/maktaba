"""Small in-memory limits. They reset on restart, which is fine for one server."""
import threading
import time
from collections import defaultdict, deque

from fastapi import HTTPException


class Limiter:
    def __init__(self, times: int, seconds: int, message: str):
        self.times, self.seconds, self.message = times, seconds, message
        self.hits = defaultdict(deque)
        self.lock = threading.Lock()

    def _recent(self, key: str) -> deque:
        hits, now = self.hits[key], time.monotonic()
        while hits and now - hits[0] > self.seconds:
            hits.popleft()
        return hits

    def check(self, key: str):
        """Refuse when the limit is already reached."""
        with self.lock:
            if len(self._recent(key)) >= self.times:
                raise HTTPException(status_code=429, detail=self.message)

    def add(self, key: str):
        with self.lock:
            if len(self.hits) > 10000:
                for k in [k for k in self.hits if not self._recent(k)]:
                    del self.hits[k]
            self._recent(key).append(time.monotonic())

    def clear(self, key: str):
        with self.lock:
            self.hits.pop(key, None)


failed_logins = Limiter(10, 15 * 60, "Too many attempts. Wait 15 minutes, then try again.")
reset_emails = Limiter(3, 60 * 60, "")
all_reset_emails = Limiter(200, 24 * 60 * 60, "Too many reset emails were sent today. Try again tomorrow.")
chat_minute = Limiter(8, 60, "You're asking quickly. Wait a minute, then try again.")
chat_day = Limiter(40, 24 * 60 * 60, "You've reached today's limit of 40 questions. Come back tomorrow.")
