from typing import List, Optional
from fastapi import APIRouter, Depends, Query
from app.core.rate_limit import enforce_maps_rate_limit
from app.schemas.maps import PlaceDetails, PlaceSuggestion
from app.schemas.response import ApiResponse
from app.services.maps import get_places_service
from app.services.maps.places_service import PlacesService

router = APIRouter(
    prefix="/places",
    tags=["Places"],
    dependencies=[Depends(enforce_maps_rate_limit)],
)


@router.get("/autocomplete", response_model=ApiResponse[List[PlaceSuggestion]])
async def autocomplete_places(
    q: str = Query(..., min_length=2, max_length=160, description="Location search query"),
    session_token: Optional[str] = Query(None, max_length=128),
    lat: Optional[float] = Query(None, ge=-90.0, le=90.0),
    lng: Optional[float] = Query(None, ge=-180.0, le=180.0),
    service: PlacesService = Depends(get_places_service),
) -> ApiResponse[List[PlaceSuggestion]]:
    """Return location autocomplete suggestions via Google Places API (New)."""
    suggestions = await service.autocomplete(
        query=q,
        session_token=session_token,
        latitude=lat,
        longitude=lng,
    )
    return ApiResponse(
        message="Location suggestions retrieved successfully",
        data=suggestions,
    )


@router.get("/{place_id}", response_model=ApiResponse[PlaceDetails])
async def get_place_details(
    place_id: str,
    session_token: Optional[str] = Query(None, max_length=128),
    service: PlacesService = Depends(get_places_service),
) -> ApiResponse[PlaceDetails]:
    """Return verified coordinates and formatted address for a place ID."""
    details = await service.get_details(
        place_id=place_id,
        session_token=session_token,
    )
    return ApiResponse(
        message="Place details retrieved successfully",
        data=details,
    )
