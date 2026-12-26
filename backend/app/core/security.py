import hashlib
import hmac
from datetime import datetime, timedelta
from typing import Optional
from jose import JWTError, jwt
import bcrypt
from app.core.config import settings

def hash_password(password: str) -> str:
    pwd_bytes = password.encode('utf-8')
    salt = bcrypt.gensalt()
    return bcrypt.hashpw(pwd_bytes, salt).decode('utf-8')

def verify_password(plain_password: str, hashed_password: str) -> bool:
    return bcrypt.checkpw(
        plain_password.encode('utf-8'),
        hashed_password.encode('utf-8')
    )

def create_access_token(data: dict, expires_delta: Optional[timedelta] = None):
    to_encode = data.copy()
    expire = datetime.utcnow() + (
        expires_delta or timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    )
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, settings.SECRET_KEY, algorithm=settings.ALGORITHM)

def password_mark(user) -> str:
    """Changes with the password, so sessions opened with the old one stop working."""
    return hmac.new(settings.SECRET_KEY.encode(), user.hashed_password.encode(), hashlib.sha256).hexdigest()[:16]

def create_session(user) -> str:
    return create_access_token({"sub": str(user.id), "pwd": password_mark(user)})

RESET_MINUTES = 30

def _reset_key(user) -> str:
    # Not the session key, so a reset link can never be used to sign in. It includes
    # the current password's hash, so a link stops working once it has been used.
    return f"reset:{settings.SECRET_KEY}:{user.hashed_password}"

def create_reset_token(user) -> str:
    expire = datetime.utcnow() + timedelta(minutes=RESET_MINUTES)
    return jwt.encode({"sub": str(user.id), "exp": expire}, _reset_key(user), algorithm="HS256")

def reset_token_owner(token: str) -> Optional[str]:
    """Who the link says it is for. Not proof: check_reset_token decides."""
    try:
        return jwt.get_unverified_claims(token).get("sub")
    except JWTError:
        return None

def check_reset_token(token: str, user) -> bool:
    try:
        return jwt.decode(token, _reset_key(user), algorithms=["HS256"]).get("sub") == str(user.id)
    except JWTError:
        return False
