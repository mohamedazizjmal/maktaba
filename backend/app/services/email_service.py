"""Email through Brevo's HTTP API, since free servers often block the usual mail ports."""
import logging

import httpx

from app.core.config import settings

logger = logging.getLogger(__name__)


def email_ready() -> bool:
    return bool(settings.BREVO_API_KEY and settings.MAIL_FROM)


def send_email(to: str, subject: str, text: str) -> bool:
    try:
        response = httpx.post(
            "https://api.brevo.com/v3/smtp/email",
            headers={"api-key": settings.BREVO_API_KEY, "accept": "application/json"},
            json={
                "sender": {"name": "Maktaba", "email": settings.MAIL_FROM},
                "to": [{"email": to}],
                "subject": subject,
                "textContent": text,
            },
            timeout=15.0,
        )
    except httpx.HTTPError as e:
        logger.error("Brevo could not be reached: %s", type(e).__name__)
        return False
    if response.is_error:
        logger.error("Brevo refused the email: %s %s", response.status_code, response.text[:300])
        return False
    return True
