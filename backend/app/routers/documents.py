"""Documents router — upload, list, ingest (OCR), flag."""

from __future__ import annotations
import hashlib
import shutil
import uuid
from datetime import datetime, timezone
from pathlib import Path
from typing import Optional

from fastapi import APIRouter, Form, HTTPException, UploadFile, File

from .. import schemas
from ..config import get_settings
from ..data_store import get_store

router = APIRouter(prefix="/documents", tags=["documents"])

UPLOAD_DIR = get_settings().data_dir / "uploads"


@router.get("/listing/{listing_id}", response_model=list[schemas.DocumentInfo])
def list_for_listing(listing_id: str):
    store = get_store()
    rows = store.list_documents_for_listing(listing_id)
    from .listings import _normalize_document
    return [_normalize_document(r) for r in rows]


@router.post("/upload", response_model=schemas.DocumentInfo, status_code=201)
async def upload_document(
    listing_id: str = Form(...),
    document_type: str = Form(...),
    file: UploadFile = File(...),
):
    """
    Upload a file for a listing+document_type slot.

    File is saved locally under data/uploads/<listing_id>/<doc_type>_<uuid>.<ext>.
    OCR is NOT triggered here — call POST /documents/{id}/ingest to run it
    (lets the frontend show 'Processing...' separately).
    """
    if document_type not in schemas.REQUIRED_DOC_TYPES + schemas.OPTIONAL_DOC_TYPES:
        raise HTTPException(400, f"Unknown document_type '{document_type}'")

    store = get_store()
    listing = store.get_listing(listing_id)
    if not listing:
        raise HTTPException(404, "Listing not found")

    UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
    listing_dir = UPLOAD_DIR / listing_id
    listing_dir.mkdir(parents=True, exist_ok=True)

    suffix = Path(file.filename or "").suffix.lower() or ".bin"
    doc_id = str(uuid.uuid4())
    dest = listing_dir / f"{document_type}_{doc_id}{suffix}"
    with open(dest, "wb") as f:
        shutil.copyfileobj(file.file, f)
    size = dest.stat().st_size

    file_hash = hashlib.sha256(dest.read_bytes()).hexdigest()[:16]

    record = {
        "id": doc_id,
        "listing_id": listing_id,
        "document_type": document_type,
        "file_url": str(dest),
        "file_size_bytes": size,
        "mime_type": file.content_type,
        "upload_status": "uploaded",
        "uploaded_at": datetime.now(timezone.utc).isoformat(),
        "doc_hash": file_hash,
        "ocr_text": None,
    }
    store.upsert_document(record)

    from .listings import _normalize_document
    return _normalize_document(record)


@router.post("/{document_id}/ingest", response_model=schemas.DocumentInfo)
def ingest_document(document_id: str, fast: bool = False):
    """
    Run OCR on a previously-uploaded document.

    `fast=True` skips OCR if the PDF appears typed and pdfplumber returns
    sufficient text (no model download needed).
    """
    store = get_store()
    target: Optional[dict] = None
    for d in store.documents:
        if d.get("id") == document_id:
            target = d
            break
    if not target:
        raise HTTPException(404, "Document not found")

    file_url = target.get("file_url")
    if not file_url or not Path(file_url).exists():
        raise HTTPException(400, f"File path missing or not on disk: {file_url}")

    target["upload_status"] = "processing"
    store.upsert_document(target)

    try:
        from ..ocr.easyocr_runner import extract_text
        result = extract_text(file_url, fast=fast)
        target["ocr_text"] = result["text"]
        target["ocr_lang"] = ",".join(result.get("languages", []))
        target["upload_status"] = "verified"
        target["processed_at"] = datetime.now(timezone.utc).isoformat()
    except Exception as e:
        target["upload_status"] = "flagged"
        target["flag_reason"] = f"OCR error: {type(e).__name__}: {e}"
    finally:
        store.upsert_document(target)

    from .listings import _normalize_document
    return _normalize_document(target)


@router.post("/{document_id}/flag", response_model=schemas.DocumentInfo)
def flag_document(document_id: str, reason: str = Form(...)):
    store = get_store()
    for d in store.documents:
        if d.get("id") == document_id:
            d["upload_status"] = "flagged"
            d["flag_reason"] = reason
            store.upsert_document(d)
            from .listings import _normalize_document
            return _normalize_document(d)
    raise HTTPException(404, "Document not found")
