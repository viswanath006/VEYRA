from typing import Any, Dict, List
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from app.api.dependencies.auth import get_current_user
from app.database.supabase_client import get_supabase_client
from app.schemas.response import ApiResponse
from app.schemas.trips import TripNoteCreate, TripNoteRecord, TripNoteUpdate
from app.services.trips.trip_access import verify_trip_owner

router = APIRouter(prefix="/trips/{trip_id}/notes", tags=["Trip Notes"])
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


@router.get("", response_model=ApiResponse[List[TripNoteRecord]])
async def list_trip_notes(
    trip_id: str,
    current_user: Dict[str, Any] = Depends(get_current_user),
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
) -> ApiResponse[List[TripNoteRecord]]:
    db = _get_authed_supabase(credentials)
    verify_trip_owner(db, current_user["id"], trip_id)
    resp = (
        db.table("trip_notes")
        .select("*")
        .eq("trip_id", trip_id)
        .order("updated_at", desc=True)
        .execute()
    )
    return ApiResponse(
        message="Trip notes retrieved",
        data=[TripNoteRecord(**r) for r in (resp.data or [])],
    )


@router.post("", response_model=ApiResponse[TripNoteRecord], status_code=status.HTTP_201_CREATED)
async def create_trip_note(
    trip_id: str,
    payload: TripNoteCreate,
    current_user: Dict[str, Any] = Depends(get_current_user),
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
) -> ApiResponse[TripNoteRecord]:
    db = _get_authed_supabase(credentials)
    verify_trip_owner(db, current_user["id"], trip_id)
    resp = (
        db.table("trip_notes")
        .insert(
            {
                "trip_id": trip_id,
                "title": payload.title.strip(),
                "content": payload.content.strip(),
                "note_type": payload.note_type,
                "created_by": current_user["id"],
            }
        )
        .execute()
    )
    return ApiResponse(message="Note created", data=TripNoteRecord(**resp.data[0]))


@router.patch("/{note_id}", response_model=ApiResponse[TripNoteRecord])
async def update_trip_note(
    trip_id: str,
    note_id: str,
    payload: TripNoteUpdate,
    current_user: Dict[str, Any] = Depends(get_current_user),
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
) -> ApiResponse[TripNoteRecord]:
    db = _get_authed_supabase(credentials)
    verify_trip_owner(db, current_user["id"], trip_id)
    updates = payload.model_dump(exclude_none=True)
    resp = (
        db.table("trip_notes")
        .update(updates)
        .eq("id", note_id)
        .eq("trip_id", trip_id)
        .execute()
    )
    if not resp.data:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Note not found.")
    return ApiResponse(message="Note updated", data=TripNoteRecord(**resp.data[0]))


@router.delete("/{note_id}", response_model=ApiResponse[dict])
async def delete_trip_note(
    trip_id: str,
    note_id: str,
    current_user: Dict[str, Any] = Depends(get_current_user),
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
) -> ApiResponse[dict]:
    db = _get_authed_supabase(credentials)
    verify_trip_owner(db, current_user["id"], trip_id)
    db.table("trip_notes").delete().eq("id", note_id).eq("trip_id", trip_id).execute()
    return ApiResponse(message="Note deleted", data={"id": note_id, "deleted": True})
