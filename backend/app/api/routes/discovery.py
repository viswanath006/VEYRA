from typing import List, Optional
from fastapi import APIRouter, Depends, Query, Response
from app.core.rate_limit import enforce_maps_rate_limit
from app.schemas.discovery import (
    CategoryDefinition,
    DiscoveryCategoryId,
    DiscoverySearchResponse,
    Place,
)
from app.schemas.response import ApiResponse
from app.services.discovery import get_discovery_service, get_photo_service
from app.services.discovery.discovery_service import DiscoveryService
from app.services.discovery.photo_service import PhotoService

router = APIRouter(
    prefix="/discovery",
    tags=["Discovery"],
    dependencies=[Depends(enforce_maps_rate_limit)],
)


@router.get("/categories", response_model=ApiResponse[List[CategoryDefinition]])
async def get_categories(
    service: DiscoveryService = Depends(get_discovery_service),
) -> ApiResponse[List[CategoryDefinition]]:
    """Return supported VEYRA discovery categories."""
    return ApiResponse(
        message="Discovery categories retrieved successfully",
        data=service.get_categories(),
    )


@router.get("/search", response_model=ApiResponse[DiscoverySearchResponse])
async def search_places(
    category: DiscoveryCategoryId = Query("all"),
    query: Optional[str] = Query(None, max_length=160),
    destination_name: Optional[str] = Query(None, max_length=160),
    lat: Optional[float] = Query(None, ge=-90.0, le=90.0),
    lng: Optional[float] = Query(None, ge=-180.0, le=180.0),
    radius: int = Query(15000, ge=500, le=50000),
    page_token: Optional[str] = Query(None, max_length=512),
    service: DiscoveryService = Depends(get_discovery_service),
) -> ApiResponse[DiscoverySearchResponse]:
    """Discover real-world places using Google Places Nearby or Text Search."""
    result = await service.search(
        category=category,
        query=query,
        destination_name=destination_name,
        latitude=lat,
        longitude=lng,
        radius_meters=radius,
        page_token=page_token,
    )
    return ApiResponse(
        message="Places discovered successfully",
        data=result,
    )


@router.get("/places/{place_id}", response_model=ApiResponse[Place])
async def get_place_details(
    place_id: str,
    service: DiscoveryService = Depends(get_discovery_service),
) -> ApiResponse[Place]:
    """Retrieve detailed place information by Google Place ID."""
    place = await service.get_place_details(place_id)
    return ApiResponse(
        message="Place details retrieved successfully",
        data=place,
    )


@router.get("/photos")
async def get_place_photo(
    name: str = Query(..., description="Google Places photo resource name"),
    max_width: int = Query(900, ge=100, le=1600),
    photo_service: PhotoService = Depends(get_photo_service),
) -> Response:
    """Proxy Google Place Photos safely without exposing the server API key."""
    image_bytes, content_type = await photo_service.get_photo(
        photo_name=name,
        max_width_px=max_width,
    )
    return Response(
        content=image_bytes,
        media_type=content_type,
        headers={"Cache-Control": "public, max-age=3600"},
    )
