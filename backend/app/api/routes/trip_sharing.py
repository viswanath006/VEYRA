from typing import Any, Dict, List
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from app.api.dependencies.auth import get_current_user
from app.core.rate_limit import enforce_maps_rate_limit
from app.database.supabase_client import get_supabase_client
from app.schemas.response import ApiResponse
from app.schemas.trips import (
    ShareLinkCreateRequest,
    ShareLinkCreateResponse,
    ShareLinkRecord,
    SharedTripPublicResponse,
)
from app.services.trips import get_trip_sharing_service
from app.services.trips.trip_access import verify_trip_owner
from app.services.trips.trip_sharing_service import TripSharingService

router = APIRouter(tags=["Trip Sharing"])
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


@router.get(
    "/trips/{trip_id}/share",
    response_model=ApiResponse[List[ShareLinkRecord]],
)
async def list_share_links(
    trip_id: str,
    current_user: Dict[str, Any] = Depends(get_current_user),
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    service: TripSharingService = Depends(get_trip_sharing_service),
) -> ApiResponse[List[ShareLinkRecord]]:
    db = _get_authed_supabase(credentials)
    verify_trip_owner(db, current_user["id"], trip_id)
    links = service.list_share_links(db, trip_id)
    return ApiResponse(message="Share links retrieved", data=links)


@router.post(
    "/trips/{trip_id}/share",
    response_model=ApiResponse[ShareLinkCreateResponse],
    status_code=status.HTTP_201_CREATED,
)
async def create_share_link(
    trip_id: str,
    payload: ShareLinkCreateRequest,
    current_user: Dict[str, Any] = Depends(get_current_user),
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    service: TripSharingService = Depends(get_trip_sharing_service),
) -> ApiResponse[ShareLinkCreateResponse]:
    db = _get_authed_supabase(credentials)
    verify_trip_owner(db, current_user["id"], trip_id)
    created = service.create_share_link(db, current_user["id"], trip_id, payload)
    return ApiResponse(message="Share link created", data=created)


@router.delete(
    "/trips/{trip_id}/share/{share_id}",
    response_model=ApiResponse[ShareLinkRecord],
)
async def revoke_share_link(
    trip_id: str,
    share_id: str,
    current_user: Dict[str, Any] = Depends(get_current_user),
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    service: TripSharingService = Depends(get_trip_sharing_service),
) -> ApiResponse[ShareLinkRecord]:
    db = _get_authed_supabase(credentials)
    verify_trip_owner(db, current_user["id"], trip_id)
    revoked = service.revoke_share_link(db, current_user["id"], trip_id, share_id)
    return ApiResponse(message="Share link revoked", data=revoked)


@router.get(
    "/shared/trip/{token}",
    response_model=ApiResponse[SharedTripPublicResponse],
    dependencies=[Depends(enforce_maps_rate_limit)],
)
async def view_shared_trip(
    token: str,
    service: TripSharingService = Depends(get_trip_sharing_service),
) -> ApiResponse[SharedTripPublicResponse]:
    db = get_supabase_client()
    shared = await service.resolve_public_share(db, token)
    return ApiResponse(message="Shared trip retrieved", data=shared)
