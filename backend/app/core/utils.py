"""Common utilities."""
import uuid
from datetime import datetime, timezone


def uid() -> str:
    return uuid.uuid4().hex


def now_utc() -> datetime:
    return datetime.now(timezone.utc)
