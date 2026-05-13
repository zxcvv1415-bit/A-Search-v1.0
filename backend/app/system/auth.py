"""Auth endpoints: /api/auth/{login, register, me, forgot-password, reset-password}."""
from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel, EmailStr, Field
from typing import Literal, Optional

from app.core.db import get_db
from app.core.security import hash_pw, verify_pw, create_token, get_current_user
from app.core.utils import uid, now_utc

router = APIRouter(prefix="/api/auth", tags=["auth"])


# ── Schemas ──────────────────────────────────────────────────────
class LoginIn(BaseModel):
    email: EmailStr
    password: str = Field(min_length=6)


class RegisterIn(BaseModel):
    email: EmailStr
    password: str = Field(min_length=6)
    name: str = Field(min_length=2, max_length=80)
    role: Literal["user", "provider"] = "user"


class UserOut(BaseModel):
    id: str
    email: str
    name: str
    role: str


class AuthOut(BaseModel):
    accessToken: str
    user: UserOut


class ForgotIn(BaseModel):
    email: EmailStr


class ResetIn(BaseModel):
    email: EmailStr
    resetCode: str
    newPassword: str = Field(min_length=6)


# ── Endpoints ─────────────────────────────────────────────────────
@router.post("/login", response_model=AuthOut)
async def login(body: LoginIn):
    db = get_db()
    user = await db.users.find_one({"email": body.email.lower()})
    if not user or not verify_pw(body.password, user.get("passwordHash", "")):
        raise HTTPException(401, "Invalid email or password")
    token = create_token({"id": user["id"], "email": user["email"], "role": user["role"]})
    return AuthOut(
        accessToken=token,
        user=UserOut(id=user["id"], email=user["email"], name=user["name"], role=user["role"]),
    )


@router.post("/register", response_model=AuthOut)
async def register(body: RegisterIn):
    db = get_db()
    email = body.email.lower()
    existing = await db.users.find_one({"email": email})
    if existing:
        raise HTTPException(409, "User with this email already exists")
    user_doc = {
        "id": uid(),
        "email": email,
        "passwordHash": hash_pw(body.password),
        "name": body.name,
        "role": body.role,
        "createdAt": now_utc().isoformat(),
    }
    await db.users.insert_one(user_doc)
    token = create_token({"id": user_doc["id"], "email": email, "role": body.role})
    return AuthOut(
        accessToken=token,
        user=UserOut(id=user_doc["id"], email=email, name=body.name, role=body.role),
    )


@router.get("/me", response_model=UserOut)
async def me(claims: dict = Depends(get_current_user)):
    db = get_db()
    user = await db.users.find_one({"id": claims["sub"]}, {"_id": 0, "passwordHash": 0})
    if not user:
        raise HTTPException(404, "User not found")
    return UserOut(id=user["id"], email=user["email"], name=user["name"], role=user["role"])


@router.post("/forgot-password")
async def forgot_password(body: ForgotIn):
    """Issue a reset code. In production: email it. Here: return for demo."""
    db = get_db()
    user = await db.users.find_one({"email": body.email.lower()})
    if not user:
        # Don't leak existence — return ok regardless.
        return {"status": "ok", "message": "If the email exists, a code was sent."}
    code = uid()[:8].upper()
    await db.users.update_one(
        {"id": user["id"]},
        {"$set": {"resetCode": code, "resetCodeExpiresAt": now_utc().isoformat()}},
    )
    # NOTE: in production deliver via email; demo returns it.
    return {"status": "ok", "message": "Reset code generated.", "demoCode": code}


@router.post("/reset-password")
async def reset_password(body: ResetIn):
    db = get_db()
    user = await db.users.find_one({"email": body.email.lower()})
    if not user or user.get("resetCode") != body.resetCode:
        raise HTTPException(400, "Invalid reset code")
    await db.users.update_one(
        {"id": user["id"]},
        {"$set": {"passwordHash": hash_pw(body.newPassword)},
         "$unset": {"resetCode": "", "resetCodeExpiresAt": ""}},
    )
    return {"status": "ok"}
