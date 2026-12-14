from typing import List
from fastapi import APIRouter, Depends
from app.core.rate_limit import enforce_maps_rate_limit
from app.schemas.maps import (
    ModeComparisonResult,
    NormalizedRoute,
    RouteCompareRequest,
    RouteComputeRequest,
)
from app.schemas.response import ApiResponse
from app.services.maps import get_routes_service
from app.services.maps.routes_service import RoutesService

router = APIRouter(
    prefix="/routes",
    tags=["Routes"],
    dependencies=[Depends(enforce_maps_rate_limit)],
)


@router.post("/compute", response_model=ApiResponse[List[NormalizedRoute]])
async def compute_routes(
    payload: RouteComputeRequest,
    service: RoutesService = Depends(get_routes_service),
) -> ApiResponse[List[NormalizedRoute]]:
    """Compute normalized routes for a single requested transport mode."""
    routes = await service.compute_routes(payload)
    return ApiResponse(
        message="Routes computed successfully",
        data=routes,
    )


@router.post("/compare", response_model=ApiResponse[List[ModeComparisonResult]])
async def compare_routes(
    payload: RouteCompareRequest,
    service: RoutesService = Depends(get_routes_service),
) -> ApiResponse[List[ModeComparisonResult]]:
    """Compare routes across multiple transport modes without failing on single-mode unavailability."""
    results = await service.compare_modes(payload)
    return ApiResponse(
        message="Transport comparison completed",
        data=results,
    )
