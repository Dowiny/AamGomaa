"""
PDF text extraction.

Strategy:
  1. Try `pdfplumber` — works great for typed/born-digital PDFs (most title deeds
     and government documents are now born-digital).
  2. If that yields too little text (likely scanned image PDF), fall back to
     rasterizing pages with pypdfium2 → image bytes → EasyOCR.

Returns plain text. Caller decides what to do with it.
"""

from __future__ import annotations
import io
import logging
from pathlib import Path
from typing import Optional

log = logging.getLogger("keheilan.ocr.pdf")

MIN_TYPED_TEXT_CHARS = 200


def extract_typed_pdf_text(pdf_path: str | Path) -> str:
    try:
        import pdfplumber
    except ImportError:
        log.warning("pdfplumber not installed")
        return ""
    try:
        with pdfplumber.open(str(pdf_path)) as pdf:
            chunks = [page.extract_text() or "" for page in pdf.pages]
        return "\n\n".join(c for c in chunks if c).strip()
    except Exception as e:
        log.warning("pdfplumber failed on %s: %s", pdf_path, e)
        return ""


def rasterize_pdf_pages(pdf_path: str | Path, *, dpi: int = 200,
                        max_pages: int = 10) -> list[bytes]:
    """Render each PDF page to PNG bytes (for OCR)."""
    try:
        import pypdfium2 as pdfium
    except ImportError:
        log.warning("pypdfium2 not installed; cannot rasterize")
        return []

    pdf = pdfium.PdfDocument(str(pdf_path))
    pages: list[bytes] = []
    for i in range(min(max_pages, len(pdf))):
        page = pdf[i]
        pil_image = page.render(scale=dpi / 72).to_pil()
        buf = io.BytesIO()
        pil_image.save(buf, format="PNG")
        pages.append(buf.getvalue())
    return pages


def is_pdf(path: str | Path) -> bool:
    p = Path(path)
    if p.suffix.lower() == ".pdf":
        return True
    try:
        with open(p, "rb") as f:
            return f.read(5) == b"%PDF-"
    except Exception:
        return False
