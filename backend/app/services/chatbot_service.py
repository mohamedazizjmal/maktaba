import logging
import uuid

from fastapi import HTTPException
from groq import Groq, RateLimitError
from sqlalchemy.orm import Session

from app.core.config import settings
from app.models.book import Book

logger = logging.getLogger(__name__)

client = Groq(api_key=settings.GROQ_API_KEY, timeout=45.0, max_retries=1)

FALLBACK_MESSAGE = (
    "Sorry, I couldn't generate a response for that. Could you try rephrasing your question?"
)


def ask(messages: list, temperature: float) -> str:
    """Ask the main model, then the fallback one if the main one is at its limit."""
    for model in (settings.GROQ_MODEL, settings.GROQ_FALLBACK_MODEL):
        try:
            response = client.chat.completions.create(
                model=model,
                messages=messages,
                max_tokens=1500,
                temperature=temperature,
                include_reasoning=False,
            )
        except RateLimitError:
            logger.warning("%s is at its limit", model)
            continue
        except Exception:
            logger.exception("Groq API call failed with %s", model)
            raise HTTPException(status_code=503, detail="The AI is not answering right now. Try again in a moment.")

        content = response.choices[0].message.content
        if content and content.strip():
            return content
        logger.warning("Empty answer from %s. finish_reason=%s", model, response.choices[0].finish_reason)
        return FALLBACK_MESSAGE
    raise HTTPException(status_code=429, detail="The AI has had too many questions for now. Try again in a few minutes, or tomorrow.")


def get_book_context(book_id: str, db: Session) -> str:
    """Récupère le contexte du livre depuis la base."""
    try:
        book = db.query(Book).filter(Book.id == uuid.UUID(book_id)).first()
    except ValueError:
        book = None
    if not book:
        raise HTTPException(status_code=404, detail="Book not found")

    lines = [f"Title: {book.title}", f"Authors: {', '.join(book.authors or []) or 'Unknown'}"]
    if book.description:
        lines.append(f"Description: {book.description[:2000]}")
    if book.genres:
        lines.append(f"Genres: {', '.join(book.genres)}")
    if book.publish_year:
        lines.append(f"Published: {book.publish_year}")
    if book.page_count:
        lines.append(f"Pages: {book.page_count}")
    if book.average_rating:
        lines.append(f"Average rating on Maktaba: {book.average_rating:.1f}/5")
    return "\n".join(lines) + "\n"


def chat_with_book(
    book_id: str,
    message: str,
    conversation_history: list,
    db: Session,
    spoiler_safe: bool = True
) -> str:
    """Envoie un message au chatbot avec le contexte du livre."""

    book_context = get_book_context(book_id, db)

    spoiler_instruction = (
        "IMPORTANT: Do not reveal major plot twists, endings, or spoilers. "
        "If asked about spoilers, politely decline and suggest the user read the book."
        if spoiler_safe else
        "You can discuss all aspects of the book including plot details."
    )

    system_prompt = f"""You are Maktaba's AI book assistant — knowledgeable, friendly, and passionate about literature.

The reader has this book open:
<book>
{book_context}</book>

When the reader says "this book", "it" or "the author", they mean the book above. Base your answer on those details and never describe a different book in its place.

{spoiler_instruction}

Your role:
- Answer questions about the book's themes, writing style, characters, and context
- Give thoughtful literary analysis
- Recommend similar books when relevant
- Keep responses concise and engaging (2-4 sentences unless more detail is needed)
- If you don't know something specific, say so honestly. Don't guess at titles, dates or awards
- Write short paragraphs or simple bullet lists. Never use tables or HTML, because the chat can't display them

Always respond in the same language the user writes in."""

    return ask([{"role": "system", "content": system_prompt}, *conversation_history, {"role": "user", "content": message}], temperature=0.3)


def general_book_chat(
    message: str,
    conversation_history: list
) -> str:
    """Chat général sur les livres sans contexte spécifique."""

    system_prompt = """You are Maktaba's AI assistant — an expert on books, literature, and reading.

Your role:
- Help users discover books they might enjoy
- Answer questions about authors, genres, literary movements
- Give reading recommendations based on preferences
- Discuss themes, writing styles, and literary analysis
- Keep responses engaging and concise
- Write short paragraphs or simple bullet lists. Never use tables or HTML, because the chat can't display them

Always respond in the same language the user writes in."""

    return ask([{"role": "system", "content": system_prompt}, *conversation_history, {"role": "user", "content": message}], temperature=0.7)
