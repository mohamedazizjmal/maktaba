from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from pydantic import BaseModel, Field
from typing import List, Literal, Optional
from app.core.limits import chat_day, chat_minute
from app.db.database import get_db
from app.models.user import User
from app.core.dependencies import get_current_user
from app.services.chatbot_service import chat_with_book, general_book_chat

router = APIRouter(prefix="/chatbot", tags=["Chatbot"])


class ChatMessage(BaseModel):
    # Never "system": that would let anyone rewrite the assistant's instructions
    role: Literal["user", "assistant"]
    content: str


class ChatRequest(BaseModel):
    message: str = Field(..., min_length=1, max_length=2000)
    book_id: Optional[str] = None
    conversation_history: List[ChatMessage] = []
    spoiler_safe: bool = True


# A plain function, so FastAPI runs it in a thread and other readers don't wait for the AI
@router.post("/")
def chat(
    request: ChatRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Envoie un message au chatbot."""
    key = str(current_user.id)
    chat_minute.check(key)
    chat_day.check(key)
    chat_minute.add(key)

    history = [{"role": m.role, "content": m.content[:4000]} for m in request.conversation_history[-10:]]
    if request.book_id:
        response = chat_with_book(request.book_id, request.message, history, db, request.spoiler_safe)
    else:
        response = general_book_chat(request.message, history)
    chat_day.add(key)
    return {"response": response, "book_id": request.book_id}
