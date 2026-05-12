"""
EasyOCR document text extraction (English + Arabic).

Loads the EasyOCR model lazily (first call downloads ~100MB to cache dir).
For PDFs: tries typed-PDF extraction first via pdfplumber; if too little
text, rasterizes pages and runs OCR. For images: OCR direct.

This entire module is dependency-light at import time — EasyOCR/torch are
only imported when `extract_text` is actually called, so the FastAPI app
can boot fast even if EasyOCR isn't installed yet.
"""

from __future__ import annotations
import logging
import os
import threading
from pathlib import Path
from typing import Any, Optional

from ..config import get_settings
from .pdf_extractor import (
    MIN_TYPED_TEXT_CHARS,
    extract_typed_pdf_text,
    is_pdf,
    rasterize_pdf_pages,
)

log = logging.getLogger("keheilan.ocr")

_reader: Optional[Any] = None
_reader_lock = threading.Lock()


def _get_reader():
    """Lazy-init EasyOCR reader; downloads models on first call."""
    global _reader
    if _reader is None:
        with _reader_lock:
            if _reader is None:
                settings = get_settings()
                cache_dir = settings.ocr_model_cache_dir
                Path(cache_dir).mkdir(parents=True, exist_ok=True)
                try:
                    import easyocr  # heavy import
                except ImportError as e:
                    raise RuntimeError(
                        "EasyOCR is not installed. Run: pip install easyocr"
                    ) from e
                lang_list = settings.ocr_lang_list or ["en"]
                log.info("Initializing EasyOCR (langs=%s, cache=%s)", lang_list, cache_dir)
                _reader = easyocr.Reader(
                    lang_list,
                    gpu=False,
                    model_storage_directory=cache_dir,
                    download_enabled=True,
                    verbose=False,
                )
                log.info("EasyOCR ready.")
    return _reader


def ocr_image_bytes(image_bytes: bytes) -> str:
    reader = _get_reader()
    try:
        result = reader.readtext(image_bytes, detail=1, paragraph=True)
    except Exception as e:
        log.warning("EasyOCR.readtext failed: %s", e)
        return ""
    chunks = []
    for item in result:
        if len(item) >= 2:
            chunks.append(str(item[1]))
    return "\n".join(chunks).strip()


def extract_text(file_path: str | Path, *, fast: bool = False) -> dict[str, Any]:
    """
    Extract text from a file path. Returns:
        { "text": str, "method": str, "n_pages": int, "languages": list[str] }
    """
    file_path = Path(file_path)
    if not file_path.exists():
        raise FileNotFoundError(str(file_path))

    settings = get_settings()
    languages = settings.ocr_lang_list

    if is_pdf(file_path):
        typed = extract_typed_pdf_text(file_path)
        if len(typed) >= MIN_TYPED_TEXT_CHARS or fast:
            return {
                "text": typed,
                "method": "pdfplumber",
                "n_pages": typed.count("\n\n") + 1,
                "languages": languages,
            }
        log.info("Typed-PDF text was short (%d chars); falling back to OCR", len(typed))
        pages = rasterize_pdf_pages(file_path, dpi=180, max_pages=10)
        chunks = []
        for i, png_bytes in enumerate(pages):
            log.info("OCR page %d/%d", i + 1, len(pages))
            chunks.append(ocr_image_bytes(png_bytes))
        full = "\n\n".join(chunks).strip()
        return {"text": full, "method": "ocr_pdf", "n_pages": len(pages), "languages": languages}

    with open(file_path, "rb") as f:
        image_bytes = f.read()
    text = ocr_image_bytes(image_bytes)
    return {"text": text, "method": "ocr_image", "n_pages": 1, "languages": languages}
