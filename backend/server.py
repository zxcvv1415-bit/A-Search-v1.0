"""
Auto Search Platform — Backend (Months 1-2 clean scope)

Single-file entry: collects auth + cities + providers routers.
"""
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.exceptions import RequestValidationError
from starlette.exceptions import HTTPException as StarletteHTTPException
import logging
import time

from app.core.config import settings
from app.core.db import init_db, close_db
from app.system.auth import router as auth_router
from app.system.health import router as health_router
from app.marketplace.cities import router as cities_router
from app.marketplace.providers import router as providers_router

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("backend")

app = FastAPI(
    title="Auto Search API",
    version="1.0.0",
    description="REST API for pre-purchase car inspection marketplace",
)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# Observability middleware
@app.middleware("http")
async def observability(request: Request, call_next):
    start = time.time()
    try:
        response = await call_next(request)
        duration_ms = int((time.time() - start) * 1000)
        response.headers["x-duration-ms"] = str(duration_ms)
        if response.status_code >= 400:
            logger.warning(f"{request.method} {request.url.path} -> {response.status_code} ({duration_ms}ms)")
        elif duration_ms > 2000:
            logger.warning(f"slow {request.method} {request.url.path} ({duration_ms}ms)")
        return response
    except Exception as exc:
        logger.exception(f"unhandled {request.method} {request.url.path}")
        return JSONResponse(
            status_code=500,
            content={"error": True, "code": "INTERNAL_ERROR", "message": str(exc)[:300]},
        )


# Unified error envelope
@app.exception_handler(StarletteHTTPException)
async def http_exc_handler(request: Request, exc: StarletteHTTPException):
    code_map = {400: "BAD_REQUEST", 401: "UNAUTHORIZED", 403: "FORBIDDEN",
                404: "NOT_FOUND", 409: "CONFLICT", 422: "VALIDATION_ERROR",
                429: "RATE_LIMITED", 500: "INTERNAL_ERROR"}
    return JSONResponse(
        status_code=exc.status_code,
        content={
            "error": True,
            "code": code_map.get(exc.status_code, "ERROR"),
            "message": str(exc.detail) if exc.detail else "Error",
        },
    )


@app.exception_handler(RequestValidationError)
async def validation_exc_handler(request: Request, exc: RequestValidationError):
    return JSONResponse(
        status_code=422,
        content={
            "error": True, "code": "VALIDATION_ERROR",
            "message": "Validation failed",
            "details": {"errors": [str(e) for e in exc.errors()]},
        },
    )


# Lifecycle
@app.on_event("startup")
async def on_startup():
    await init_db()
    logger.info("DB initialized")


@app.on_event("shutdown")
async def on_shutdown():
    await close_db()


# Routers
app.include_router(health_router)
app.include_router(auth_router)
app.include_router(cities_router)
app.include_router(providers_router)
