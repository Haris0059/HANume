"""Passwords, login tokens and "who is calling"."""

from datetime import UTC, datetime, timedelta
from typing import Annotated

import bcrypt
import jwt
from fastapi import Depends, HTTPException
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from app import db
from app.config import get_settings

bearer = HTTPBearer(auto_error=False)


def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode(), bcrypt.gensalt()).decode()


def check_password(password: str, password_hash: str) -> bool:
    return bcrypt.checkpw(password.encode(), password_hash.encode())


def create_token(user_id: int) -> str:
    s = get_settings()
    expires = datetime.now(UTC) + timedelta(hours=s.token_hours)
    return jwt.encode({"sub": str(user_id), "exp": expires}, s.jwt_secret, algorithm="HS256")


def current_user(
    creds: Annotated[HTTPAuthorizationCredentials | None, Depends(bearer)],
) -> dict:
    if creds is None:
        raise HTTPException(401, "Not logged in")
    try:
        payload = jwt.decode(creds.credentials, get_settings().jwt_secret, algorithms=["HS256"])
    except jwt.PyJWTError:
        raise HTTPException(401, "Invalid or expired token") from None
    user = db.user_by_id(int(payload["sub"]))
    if user is None:
        raise HTTPException(401, "User no longer exists")
    return user


CurrentUser = Annotated[dict, Depends(current_user)]


def optional_user(
    creds: Annotated[HTTPAuthorizationCredentials | None, Depends(bearer)],
) -> dict | None:
    """The logged-in user, or None for a guest (the frontend sends X-Guest-Id instead)."""
    return None if creds is None else current_user(creds)


UserOrGuest = Annotated[dict | None, Depends(optional_user)]


def require_role(*roles: str):
    def check(user: CurrentUser) -> dict:
        if user["role"] not in roles:
            raise HTTPException(403, f"Needs role: {', '.join(roles)}")
        return user

    return check
