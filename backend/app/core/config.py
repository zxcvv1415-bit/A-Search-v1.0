"""Pydantic-driven settings (loaded from .env)."""
from __future__ import annotations
import os
from pathlib import Path
from typing import List
from dotenv import load_dotenv

BACKEND_ROOT = Path(__file__).resolve().parents[2]
load_dotenv(BACKEND_ROOT / ".env")


class Settings:
    # MongoDB
    MONGO_URL: str = os.environ.get("MONGO_URL", "mongodb://localhost:27017")
    DB_NAME: str = os.environ.get("DB_NAME", "auto_search")

    # JWT
    JWT_SECRET: str = os.environ.get("JWT_SECRET", "change-me-in-production")
    JWT_ALGO: str = "HS256"
    JWT_EXPIRES_DAYS: int = 7

    # Admin seed
    ADMIN_EMAIL: str = os.environ.get("ADMIN_EMAIL", "admin@autosearch.local")
    ADMIN_PASSWORD: str = os.environ.get("ADMIN_PASSWORD", "Admin123!")

    # CORS
    CORS_ORIGINS: List[str] = (
        os.environ.get("CORS_ORIGINS", "*").split(",")
        if os.environ.get("CORS_ORIGINS") else ["*"]
    )


settings = Settings()
