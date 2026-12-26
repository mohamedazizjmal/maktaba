from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from sqlalchemy.orm import Session
from app.db.database import get_db
from app.models.user import User
from jose import jwt, JWTError
from app.core.config import settings
from app.core.security import password_mark
import hmac
import uuid

security = HTTPBearer()

def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(security),
    db: Session = Depends(get_db)
) -> User:
    token = credentials.credentials

    try:
        payload = jwt.decode(
            token,
            settings.SECRET_KEY,
            algorithms=[settings.ALGORITHM]
        )
        user_id = payload.get("sub")
        if not user_id:
            raise HTTPException(status_code=401, detail="Invalid token")
        user_uuid = uuid.UUID(str(user_id))
    except JWTError:
        raise HTTPException(status_code=401, detail="Your session has expired. Sign in again.")
    except ValueError:
        raise HTTPException(status_code=401, detail="Invalid user ID")

    user = db.query(User).filter(User.id == user_uuid).first()
    if not user:
        raise HTTPException(status_code=401, detail="This account no longer exists")

    # Sessions from before this check carry no mark and simply expire
    if "pwd" in payload and not hmac.compare_digest(str(payload["pwd"]), password_mark(user)):
        raise HTTPException(status_code=401, detail="Your password was changed. Sign in again.")

    return user
