from typing import Any, Dict, List
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from app.api.dependencies.auth import get_current_user
from app.database.supabase_client import get_supabase_client
from app.schemas.response import ApiResponse
from app.schemas.trips import (
    TripPackingCreate,
    TripPackingItemRecord,
    TripPackingUpdate,
)
from app.services.trips.trip_access import verify_trip_owner

router = APIRouter(prefix="/trips/{trip_id}/packing", tags=["Trip Packing"])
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


@router.get("", response_model=ApiResponse[List[TripPackingItemRecord]])
async def list_trip_packing(
    trip_id: str,
    current_user: Dict[str, Any] = Depends(get_current_user),
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
) -> ApiResponse[List[TripPackingItemRecord]]:
    db = _get_authed_supabase(credentials)
    verify_trip_owner(db, current_user["id"], trip_id)
    resp = (
        db.table("trip_packing_items")
        .select("*")
        .eq("trip_id", trip_id)
        .order("display_order", desc=False)
        .execute()
    )
    return ApiResponse(
        message="Packing checklist retrieved",
        data=[TripPackingItemRecord(**r) for r in (resp.data or [])],
    )


@router.post("", response_model=ApiResponse[TripPackingItemRecord], status_code=status.HTTP_201_CREATED)
async def add_packing_item(
    trip_id: str,
    payload: TripPackingCreate,
    current_user: Dict[str, Any] = Depends(get_current_user),
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
) -> ApiResponse[TripPackingItemRecord]:
    db = _get_authed_supabase(credentials)
    verify_trip_owner(db, current_user["id"], trip_id)
    resp = (
        db.table("trip_packing_items")
        .insert(
            {
                "trip_id": trip_id,
                "category": payload.category,
                "item_name": payload.item_name.strip(),
                "is_packed": False,
                "is_custom": payload.is_custom,
                "display_order": 0,
            }
        )
        .execute()
    )
    return ApiResponse(message="Packing item added", data=TripPackingItemRecord(**resp.data[0]))


@router.patch("/{item_id}", response_model=ApiResponse[TripPackingItemRecord])
async def update_packing_item(
    trip_id: str,
    item_id: str,
    payload: TripPackingUpdate,
    current_user: Dict[str, Any] = Depends(get_current_user),
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
) -> ApiResponse[TripPackingItemRecord]:
    db = _get_authed_supabase(credentials)
    verify_trip_owner(db, current_user["id"], trip_id)
    updates = payload.model_dump(exclude_none=True)
    resp = (
        db.table("trip_packing_items")
        .update(updates)
        .eq("id", item_id)
        .eq("trip_id", trip_id)
        .execute()
    )
    if not resp.data:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Packing item not found.")
    return ApiResponse(message="Packing item updated", data=TripPackingItemRecord(**resp.data[0]))


@router.delete("/{item_id}", response_model=ApiResponse[dict])
async def delete_packing_item(
    trip_id: str,
    item_id: str,
    current_user: Dict[str, Any] = Depends(get_current_user),
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
) -> ApiResponse[dict]:
    db = _get_authed_supabase(credentials)
    verify_trip_owner(db, current_user["id"], trip_id)
    db.table("trip_packing_items").delete().eq("id", item_id).eq("trip_id", trip_id).execute()
    return ApiResponse(message="Packing item deleted", data={"id": item_id, "deleted": True})
