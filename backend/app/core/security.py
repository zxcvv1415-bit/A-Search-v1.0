"""JWT + bcrypt helpers."""
from datetime import datetime, timezone, timedelta
import bcrypt
import jwt
from fastapi import Request, HTTPException, Depends
from app.core.config import settings


def hash_pw(password: str) -> str:
    return bcrypt.hashpw(password.encode("utf-8"), bcrypt.gensalt(rounds=12)).decode("utf-8")


def verify_pw(password: str, hashed: str) -> bool:
    try:
        return bcrypt.checkpw(password.encode("utf-8"), hashed.encode("utf-8"))
    except Exception:
        return False


def create_token(user: dict) -> str:
    now = datetime.now(timezone.utc)
    payload = {
        "sub": user["id"],
        "email": user["email"],
        "role": user.get("role", "customer"),
        "iat": int(now.timestamp()),
        "exp": int((now + timedelta(days=settings.JWT_EXPIRES_DAYS)).timestamp()),
    }
    return jwt.encode(payload, settings.JWT_SECRET, algorithm=settings.JWT_ALGO)


def decode_token(token: str) -> dict:
    try:
        return jwt.decode(token, settings.JWT_SECRET, algorithms=[settings.JWT_ALGO])
    except jwt.ExpiredSignatureError:
        raise HTTPException(401, "Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(401, "Invalid token")


def _extract_bearer(request: Request) -> str:
    auth = request.headers.get("authorization", "")
    if not auth.startswith("Bearer "):
        raise HTTPException(401, "Missing Bearer token")
    return auth[7:]


async def get_current_user(request: Request) -> dict:
    """Dependency: returns JWT payload {sub, email, role, ...}."""
    token = _extract_bearer(request)
    return decode_token(token)


async def require_admin(request: Request) -> dict:
    payload = await get_current_user(request)
    if payload.get("role") != "admin":
        raise HTTPException(403, "Admin role required")
    return payload


async def require_provider(request: Request) -> dict:
    payload = await get_current_user(request)
    if payload.get("role") not in ("provider", "admin"):
        raise HTTPException(403, "Provider role required")
    return payload
