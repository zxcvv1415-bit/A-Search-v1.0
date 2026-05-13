"""Health endpoint."""
from fastapi import APIRouter
from app.core.db import get_db
from app.core.utils import now_utc

router = APIRouter(tags=["system"])


@router.get("/api/health")
async def health():
    db = get_db()
    try:
        await db.command("ping")
        db_status = "connected"
    except Exception:
        db_status = "disconnected"
    return {"status": "ok", "db": db_status, "timestamp": now_utc().isoformat()}
