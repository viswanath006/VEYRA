from typing import Any, Dict
from fastapi import APIRouter, Depends
from app.api.dependencies.auth import get_current_user
from app.schemas.itinerary import (
    GeneratedItinerary,
    ItineraryReviseRequest,
    ItineraryValidateRequest,
    ItineraryValidationReport,
    TripBriefRequest,
)
from app.schemas.response import ApiResponse
from app.services.ai.ai_config import enforce_user_ai_quota
from app.services.itinerary import (
    get_itinerary_generator,
    get_itinerary_reviser,
    get_itinerary_validator,
)
from app.services.itinerary.itinerary_generator import ItineraryGenerator
from app.services.itinerary.itinerary_reviser import ItineraryReviser
from app.services.itinerary.itinerary_validator import ItineraryValidator

router = APIRouter(prefix="/itineraries", tags=["Itineraries"])


@router.post("/generate", response_model=ApiResponse[GeneratedItinerary])
async def generate_itinerary(
    payload: TripBriefRequest,
    current_user: Dict[str, Any] = Depends(get_current_user),
    generator: ItineraryGenerator = Depends(get_itinerary_generator),
) -> ApiResponse[GeneratedItinerary]:
    """Generate a personalized, validated day-wise itinerary for the authenticated user."""
    enforce_user_ai_quota(current_user["id"])
    itinerary = await generator.generate(payload)
    return ApiResponse(
        message="Itinerary generated successfully",
        data=itinerary,
    )


@router.post("/revise", response_model=ApiResponse[GeneratedItinerary])
async def revise_itinerary(
    payload: ItineraryReviseRequest,
    current_user: Dict[str, Any] = Depends(get_current_user),
    reviser: ItineraryReviser = Depends(get_itinerary_reviser),
) -> ApiResponse[GeneratedItinerary]:
    """Revise an existing itinerary (full, single-day, or activity-level)."""
    if payload.scope in ("full", "day", "preferences"):
        enforce_user_ai_quota(current_user["id"])
    updated = await reviser.revise(payload)
    return ApiResponse(
        message="Itinerary revised successfully",
        data=updated,
    )


@router.post("/validate", response_model=ApiResponse[ItineraryValidationReport])
async def validate_itinerary(
    payload: ItineraryValidateRequest,
    _: Dict[str, Any] = Depends(get_current_user),
    validator: ItineraryValidator = Depends(get_itinerary_validator),
) -> ApiResponse[ItineraryValidationReport]:
    """Independently validate an itinerary against trip requirements."""
    report = validator.validate(payload.itinerary, payload.tripBrief)
    return ApiResponse(
        message="Itinerary validation completed",
        data=report,
    )
