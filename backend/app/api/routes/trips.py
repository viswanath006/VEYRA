from typing import Any, Dict, List
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from app.api.dependencies.auth import get_current_user
from app.database.supabase_client import get_supabase_client
from app.schemas.response import ApiResponse
from app.schemas.trips import (
    HydratedTripResponse,
    TripCreateRequest,
    TripSaveItineraryRequest,
    TripSummary,
    TripUpdateRequest,
    TripVersionRecord,
)
from app.services.trips import get_trip_service
from app.services.trips.trip_service import TripService

router = APIRouter(prefix="/trips", tags=["Trips"])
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


@router.post("", response_model=ApiResponse[TripSummary], status_code=status.HTTP_201_CREATED)
async def create_trip(
    payload: TripCreateRequest,
    current_user: Dict[str, Any] = Depends(get_current_user),
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    service: TripService = Depends(get_trip_service),
) -> ApiResponse[TripSummary]:
    db = _get_authed_supabase(credentials)
    trip = await service.create_trip(db, current_user["id"], payload)
    return ApiResponse(message="Trip created", data=trip)


@router.get("", response_model=ApiResponse[List[TripSummary]])
async def list_trips(
    current_user: Dict[str, Any] = Depends(get_current_user),
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    service: TripService = Depends(get_trip_service),
) -> ApiResponse[List[TripSummary]]:
    db = _get_authed_supabase(credentials)
    items = await service.list_trips(db, current_user["id"])
    return ApiResponse(message="Trips retrieved", data=items)


@router.post("/save-itinerary", response_model=ApiResponse[HydratedTripResponse])
async def save_new_itinerary(
    payload: TripSaveItineraryRequest,
    current_user: Dict[str, Any] = Depends(get_current_user),
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    service: TripService = Depends(get_trip_service),
) -> ApiResponse[HydratedTripResponse]:
    db = _get_authed_supabase(credentials)
    hydrated = await service.save_itinerary(db, current_user["id"], payload)
    return ApiResponse(message="Itinerary saved to My Trips", data=hydrated)


@router.post("/{trip_id}/save-itinerary", response_model=ApiResponse[HydratedTripResponse])
async def save_existing_trip_itinerary(
    trip_id: str,
    payload: TripSaveItineraryRequest,
    current_user: Dict[str, Any] = Depends(get_current_user),
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    service: TripService = Depends(get_trip_service),
) -> ApiResponse[HydratedTripResponse]:
    db = _get_authed_supabase(credentials)
    payload.trip_id = trip_id
    hydrated = await service.save_itinerary(db, current_user["id"], payload)
    return ApiResponse(message="Trip itinerary updated", data=hydrated)


@router.get("/{trip_id}", response_model=ApiResponse[HydratedTripResponse])
async def get_trip(
    trip_id: str,
    current_user: Dict[str, Any] = Depends(get_current_user),
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    service: TripService = Depends(get_trip_service),
) -> ApiResponse[HydratedTripResponse]:
    db = _get_authed_supabase(credentials)
    hydrated = await service.get_hydrated_trip(db, current_user["id"], trip_id)
    return ApiResponse(message="Trip retrieved", data=hydrated)


@router.patch("/{trip_id}", response_model=ApiResponse[TripSummary])
async def update_trip(
    trip_id: str,
    payload: TripUpdateRequest,
    current_user: Dict[str, Any] = Depends(get_current_user),
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    service: TripService = Depends(get_trip_service),
) -> ApiResponse[TripSummary]:
    db = _get_authed_supabase(credentials)
    updated = await service.update_trip(db, current_user["id"], trip_id, payload)
    return ApiResponse(message="Trip updated", data=updated)


@router.post("/{trip_id}/duplicate", response_model=ApiResponse[TripSummary])
async def duplicate_trip(
    trip_id: str,
    current_user: Dict[str, Any] = Depends(get_current_user),
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    service: TripService = Depends(get_trip_service),
) -> ApiResponse[TripSummary]:
    db = _get_authed_supabase(credentials)
    copy = await service.duplicate_trip(db, current_user["id"], trip_id)
    return ApiResponse(message="Trip duplicated", data=copy)


@router.post("/{trip_id}/archive", response_model=ApiResponse[TripSummary])
async def archive_trip(
    trip_id: str,
    current_user: Dict[str, Any] = Depends(get_current_user),
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    service: TripService = Depends(get_trip_service),
) -> ApiResponse[TripSummary]:
    db = _get_authed_supabase(credentials)
    archived = service.archive_trip(db, current_user["id"], trip_id)
    return ApiResponse(message="Trip archived", data=archived)


@router.post("/{trip_id}/restore", response_model=ApiResponse[TripSummary])
async def restore_trip(
    trip_id: str,
    current_user: Dict[str, Any] = Depends(get_current_user),
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    service: TripService = Depends(get_trip_service),
) -> ApiResponse[TripSummary]:
    db = _get_authed_supabase(credentials)
    restored = service.restore_trip(db, current_user["id"], trip_id)
    return ApiResponse(message="Trip restored", data=restored)


@router.delete("/{trip_id}", response_model=ApiResponse[dict])
async def delete_trip(
    trip_id: str,
    current_user: Dict[str, Any] = Depends(get_current_user),
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    service: TripService = Depends(get_trip_service),
) -> ApiResponse[dict]:
    db = _get_authed_supabase(credentials)
    service.delete_trip(db, current_user["id"], trip_id)
    return ApiResponse(message="Trip deleted", data={"id": trip_id, "deleted": True})


@router.get("/{trip_id}/versions", response_model=ApiResponse[List[TripVersionRecord]])
async def get_trip_versions(
    trip_id: str,
    current_user: Dict[str, Any] = Depends(get_current_user),
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    service: TripService = Depends(get_trip_service),
) -> ApiResponse[List[TripVersionRecord]]:
    db = _get_authed_supabase(credentials)
    versions = service.get_versions(db, current_user["id"], trip_id)
    return ApiResponse(message="Trip version history retrieved", data=versions)
