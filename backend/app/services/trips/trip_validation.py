from datetime import date
from fastapi import HTTPException, status
from app.services.budget.cost_providers import SUPPORTED_CURRENCIES

MAX_ATTACHMENT_BYTES = 5 * 1024 * 1024  # 5 MB
ALLOWED_MIME_TYPES = {
    "application/pdf",
    "image/jpeg",
    "image/png",
    "image/webp",
}


def validate_trip_dates(departure: date, return_date: date) -> None:
    if return_date < departure:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Return date cannot precede departure date.",
        )


def validate_trip_currency(currency: str) -> str:
    norm = currency.strip().upper()
    if norm not in SUPPORTED_CURRENCIES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Unsupported currency '{norm}'.",
        )
    return norm


def validate_attachment_file(
    file_name: str,
    content_type: str,
    content_bytes: bytes,
) -> None:
    if len(content_bytes) == 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Uploaded file is empty.",
        )
    if len(content_bytes) > MAX_ATTACHMENT_BYTES:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail="File exceeds maximum allowed size of 5 MB.",
        )
    if content_type not in ALLOWED_MIME_TYPES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Only PDF, JPEG, PNG, and WEBP files are permitted.",
        )

    # Verify magic bytes rather than trusting extension or Content-Type header alone
    if content_type == "application/pdf" and not content_bytes.startswith(b"%PDF-"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="File content does not match PDF signature.",
        )
    if content_type == "image/jpeg" and not content_bytes.startswith(b"\xff\xd8\xff"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="File content does not match JPEG signature.",
        )
    if content_type == "image/png" and not content_bytes.startswith(b"\x89PNG\r\n\x1a\n"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="File content does not match PNG signature.",
        )
    if content_type == "image/webp" and not (
        content_bytes[:4] == b"RIFF" and content_bytes[8:12] == b"WEBP"
    ):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="File content does not match WEBP signature.",
        )
