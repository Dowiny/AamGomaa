"""Keheilan FarmScore Marketplace — FastAPI entry point."""

from __future__ import annotations
import logging

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from .config import get_settings
from .data_store import get_store
from .routers import (
    listings,
    farmscore,
    insights,
    documents,
    investments,
    users,
)


def _configure_logging(level: str) -> None:
    logging.basicConfig(
        level=getattr(logging, level.upper(), logging.INFO),
        format="%(asctime)s %(levelname)-7s [%(name)s] %(message)s",
    )


settings = get_settings()
_configure_logging(settings.app_log_level)
log = logging.getLogger("keheilan")

app = FastAPI(
    title="Keheilan FarmScore Marketplace API",
    description="AI-first fractional agriculture investment platform.",
    version="0.1.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:3000",
        "http://localhost:4173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/", tags=["meta"])
def root():
    store = get_store()
    return {
        "name": "Keheilan FarmScore Marketplace API",
        "version": "0.1.0",
        "store_mode": store.mode,
        "supabase_configured": settings.supabase_configured,
        "gemini_configured": settings.gemini_configured,
        "groq_configured": settings.groq_configured,
        "docs": "/docs",
    }


@app.get("/healthz", tags=["meta"])
def healthz():
    return {"status": "ok"}


app.include_router(listings.router)
app.include_router(farmscore.router)
app.include_router(insights.router)
app.include_router(documents.router)
app.include_router(investments.router)
app.include_router(users.router)


@app.on_event("startup")
def on_startup() -> None:
    store = get_store()
    log.info("Keheilan API starting. store=%s gemini=%s groq=%s",
             store.mode, settings.gemini_configured, settings.groq_configured)
