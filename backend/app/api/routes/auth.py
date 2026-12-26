from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.db.database import get_db
from app.schemas.user import AccountDelete, PasswordChange, Token, UserCreate, UserLogin, UserUpdate
from app.services.auth_service import change_password, delete_account, login_user, register_user
from app.core.dependencies import get_current_user
from app.models.user import User
from app.core.security import create_access_token

router = APIRouter(prefix="/auth", tags=["Authentication"])


def me(user: User):
    return {
        "id": str(user.id),
        "email": user.email,
        "username": user.username,
        "full_name": user.full_name,
        "bio": user.bio,
        "avatar_url": user.avatar_url,
        "created_at": user.created_at,
    }


@router.post("/register", response_model=Token)
def register(user_data: UserCreate, db: Session = Depends(get_db)):
    user = register_user(db, user_data)
    token = create_access_token({"sub": str(user.id)})
    return {"access_token": token, "token_type": "bearer", "user": user}


@router.post("/login", response_model=Token)
def login(credentials: UserLogin, db: Session = Depends(get_db)):
    return login_user(db, credentials.email, credentials.password)


@router.get("/me")
def get_me(current_user: User = Depends(get_current_user)):
    return me(current_user)


@router.patch("/me")
def update_me(data: UserUpdate, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    for field, value in data.model_dump(exclude_unset=True).items():
        setattr(current_user, field, (value or "").strip() or None)
    db.commit()
    db.refresh(current_user)
    return me(current_user)


@router.post("/password")
def update_password(data: PasswordChange, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    change_password(db, current_user, data.current_password, data.new_password)
    return {"message": "Password changed"}


@router.post("/delete")
def delete_me(data: AccountDelete, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    delete_account(db, current_user, data.password)
    return {"message": "Account deleted"}
