from typing import Any, Dict, List
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from app.api.dependencies.auth import get_current_user
from app.database.supabase_client import get_supabase_client
from app.schemas.discovery import SavedPlaceCreateRequest, SavedPlaceRecord
from app.schemas.response import ApiResponse

router = APIRouter(prefix="/saved-places", tags=["Saved Places"])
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


@router.get("", response_model=ApiResponse[List[SavedPlaceRecord]])
async def list_saved_places(
    current_user: Dict[str, Any] = Depends(get_current_user),
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
) -> ApiResponse[List[SavedPlaceRecord]]:
    """Return the authenticated user's saved Google Place IDs."""
    client = _get_authed_supabase(credentials)
    resp = (
        client.table("saved_places")
        .select("id, place_id, created_at")
        .eq("user_id", current_user["id"])
        .order("created_at", desc=True)
        .execute()
    )
    rows = resp.data or []
    return ApiResponse(
        message="Saved places retrieved successfully",
        data=[SavedPlaceRecord(**row) for row in rows],
    )


@router.post("", response_model=ApiResponse[SavedPlaceRecord], status_code=status.HTTP_201_CREATED)
async def add_saved_place(
    payload: SavedPlaceCreateRequest,
    current_user: Dict[str, Any] = Depends(get_current_user),
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
) -> ApiResponse[SavedPlaceRecord]:
    """Save a Google Place ID for the authenticated user (idempotent)."""
    client = _get_authed_supabase(credentials)
    place_id = payload.place_id.strip()

    resp = (
        client.table("saved_places")
        .upsert(
            {"user_id": current_user["id"], "place_id": place_id},
            on_conflict="user_id,place_id",
        )
        .execute()
    )
    rows = resp.data or []
    if not rows:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Unable to save place.",
        )
    return ApiResponse(
        message="Place saved to favourites",
        data=SavedPlaceRecord(**rows[0]),
    )


@router.delete("/{place_id}", response_model=ApiResponse[dict])
async def remove_saved_place(
    place_id: str,
    current_user: Dict[str, Any] = Depends(get_current_user),
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
) -> ApiResponse[dict]:
    """Remove a saved Google Place ID for the authenticated user."""
    client = _get_authed_supabase(credentials)
    (
        client.table("saved_places")
        .delete()
        .eq("user_id", current_user["id"])
        .eq("place_id", place_id.strip())
        .execute()
    )
    return ApiResponse(
        message="Place removed from favourites",
        data={"place_id": place_id.strip(), "removed": True},
    )
