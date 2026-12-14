from typing import Any, Dict, List
import uuid
from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from app.api.dependencies.auth import get_current_user
from app.database.supabase_client import get_supabase_client
from app.schemas.response import ApiResponse
from app.schemas.trips import AttachmentType, TripAttachmentRecord
from app.services.trips.trip_access import verify_trip_owner
from app.services.trips.trip_validation import validate_attachment_file

BUCKET_NAME = "veyra-trip-documents"
SIGNED_URL_TTL_SECONDS = 120

router = APIRouter(prefix="/trips/{trip_id}/attachments", tags=["Trip Attachments"])
bearer_scheme = HTTPBearer(auto_error=False)


def _get_authed_supabase(credentials: HTTPAuthorizationCredentials | None):
    client = get_supabase_client()
    if client is None:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Database service is not configured.",
        )
    if credentials and credentials.credentials:
        client.postgrest.auth(credentials.credentials)
    return client


@router.get("", response_model=ApiResponse[List[TripAttachmentRecord]])
async def list_attachments(
    trip_id: str,
    current_user: Dict[str, Any] = Depends(get_current_user),
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
) -> ApiResponse[List[TripAttachmentRecord]]:
    db = _get_authed_supabase(credentials)
    verify_trip_owner(db, current_user["id"], trip_id)
    resp = (
        db.table("trip_attachments")
        .select("id, trip_id, file_name, content_type, file_size_bytes, attachment_type, created_at")
        .eq("trip_id", trip_id)
        .order("created_at", desc=True)
        .execute()
    )
    return ApiResponse(
        message="Attachments retrieved",
        data=[TripAttachmentRecord(**r) for r in (resp.data or [])],
    )


@router.post("", response_model=ApiResponse[TripAttachmentRecord], status_code=status.HTTP_201_CREATED)
async def upload_attachment(
    trip_id: str,
    file: UploadFile = File(...),
    attachment_type: AttachmentType = Form("document"),
    current_user: Dict[str, Any] = Depends(get_current_user),
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
) -> ApiResponse[TripAttachmentRecord]:
    db = _get_authed_supabase(credentials)
    verify_trip_owner(db, current_user["id"], trip_id)

    content_bytes = await file.read()
    content_type = (file.content_type or "").lower()
    file_name = (file.filename or "document").strip()[:140]

    validate_attachment_file(file_name, content_type, content_bytes)

    attachment_id = str(uuid.uuid4())
    storage_path = f"{current_user['id']}/{trip_id}/{attachment_id}"

    try:
        db.storage.from_(BUCKET_NAME).upload(
            path=storage_path,
            file=content_bytes,
            file_options={"content-type": content_type},
        )
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Unable to upload document to private storage.",
        ) from exc

    resp = (
        db.table("trip_attachments")
        .insert(
            {
                "id": attachment_id,
                "trip_id": trip_id,
                "file_name": file_name,
                "storage_path": storage_path,
                "content_type": content_type,
                "file_size_bytes": len(content_bytes),
                "attachment_type": attachment_type,
                "created_by": current_user["id"],
            }
        )
        .execute()
    )
    return ApiResponse(
        message="Document uploaded securely",
        data=TripAttachmentRecord(**resp.data[0]),
    )


@router.get("/{attachment_id}/download", response_model=ApiResponse[dict])
async def get_attachment_download_url(
    trip_id: str,
    attachment_id: str,
    current_user: Dict[str, Any] = Depends(get_current_user),
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
) -> ApiResponse[dict]:
    db = _get_authed_supabase(credentials)
    verify_trip_owner(db, current_user["id"], trip_id)
    resp = (
        db.table("trip_attachments")
        .select("*")
        .eq("id", attachment_id)
        .eq("trip_id", trip_id)
        .maybe_single()
        .execute()
    )
    if not resp.data:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Attachment not found.")

    signed = db.storage.from_(BUCKET_NAME).create_signed_url(
        resp.data["storage_path"], SIGNED_URL_TTL_SECONDS
    )
    signed_url = signed.get("signedURL") or signed.get("signedUrl")
    if not signed_url:
        raise HTTPException(
            status.HTTP_502_BAD_GATEWAY, "Unable to generate signed download URL."
        )
    return ApiResponse(
        message="Short-lived download URL generated",
        data={"url": signed_url, "expires_in_seconds": SIGNED_URL_TTL_SECONDS},
    )


@router.delete("/{attachment_id}", response_model=ApiResponse[dict])
async def delete_attachment(
    trip_id: str,
    attachment_id: str,
    current_user: Dict[str, Any] = Depends(get_current_user),
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
) -> ApiResponse[dict]:
    db = _get_authed_supabase(credentials)
    verify_trip_owner(db, current_user["id"], trip_id)
    resp = (
        db.table("trip_attachments")
        .select("*")
        .eq("id", attachment_id)
        .eq("trip_id", trip_id)
        .maybe_single()
        .execute()
    )
    if not resp.data:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Attachment not found.")

    try:
        db.storage.from_(BUCKET_NAME).remove([resp.data["storage_path"]])
    except Exception:
        pass

    db.table("trip_attachments").delete().eq("id", attachment_id).eq(
        "trip_id", trip_id
    ).execute()
    return ApiResponse(
        message="Attachment deleted",
        data={"id": attachment_id, "deleted": True},
    )
