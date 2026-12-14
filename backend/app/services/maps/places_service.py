from typing import List, Optional
from app.schemas.maps import PlaceDetails, PlaceSuggestion
from app.services.maps.base_provider import MapsProvider, MapsValidationError


class PlacesService:
    """Service layer for location autocomplete and place details."""

    def __init__(self, provider: MapsProvider):
        self.provider = provider

    async def autocomplete(
        self,
        query: str,
        session_token: Optional[str] = None,
        latitude: Optional[float] = None,
        longitude: Optional[float] = None,
    ) -> List[PlaceSuggestion]:
        cleaned = query.strip()
        if len(cleaned) < 2:
            raise MapsValidationError("Search query must be at least 2 characters.")
        if len(cleaned) > 160:
            raise MapsValidationError("Search query is too long.")
        return await self.provider.autocomplete_places(
            query=cleaned,
            session_token=session_token,
            latitude=latitude,
            longitude=longitude,
        )

    async def get_details(
        self,
        place_id: str,
        session_token: Optional[str] = None,
    ) -> PlaceDetails:
        cleaned = place_id.strip()
        if not cleaned:
            raise MapsValidationError("Place identifier is required.")
        return await self.provider.get_place_details(
            place_id=cleaned,
            session_token=session_token,
        )
