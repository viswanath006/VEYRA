from abc import ABC, abstractmethod
from datetime import datetime
from typing import Any, Dict, List, Optional
from app.schemas.maps import (
    LocationPoint,
    PlaceDetails,
    PlaceSuggestion,
    RouteModifiersInput,
)


class MapsProviderError(Exception):
    """Base error for mapping and routing provider operations."""

    def __init__(self, message: str, status_code: int = 502, code: str = "MAPS_ERROR"):
        self.message = message
        self.status_code = status_code
        self.code = code
        super().__init__(message)


class MapsConfigurationError(MapsProviderError):
    def __init__(self, message: str = "Google Maps API credentials are not configured."):
        super().__init__(message, status_code=503, code="MAPS_NOT_CONFIGURED")


class MapsRateLimitError(MapsProviderError):
    def __init__(self, message: str = "Maps provider rate limit or quota exceeded."):
        super().__init__(message, status_code=429, code="MAPS_RATE_LIMITED")


class MapsTimeoutError(MapsProviderError):
    def __init__(self, message: str = "Maps provider request timed out."):
        super().__init__(message, status_code=504, code="MAPS_TIMEOUT")


class MapsValidationError(MapsProviderError):
    def __init__(self, message: str):
        super().__init__(message, status_code=400, code="MAPS_VALIDATION_ERROR")


class NoRouteFoundError(MapsProviderError):
    def __init__(self, message: str = "No route found for the selected mode and locations."):
        super().__init__(message, status_code=404, code="NO_ROUTE_FOUND")


class MapsProvider(ABC):
    """Abstract interface for location search and route calculation providers."""

    provider_name: str = "base"

    @abstractmethod
    async def autocomplete_places(
        self,
        query: str,
        session_token: Optional[str] = None,
        latitude: Optional[float] = None,
        longitude: Optional[float] = None,
    ) -> List[PlaceSuggestion]:
        ...

    @abstractmethod
    async def get_place_details(
        self,
        place_id: str,
        session_token: Optional[str] = None,
    ) -> PlaceDetails:
        ...

    @abstractmethod
    async def compute_routes_raw(
        self,
        origin: LocationPoint,
        destination: LocationPoint,
        travel_mode: str,
        departure_time: Optional[datetime] = None,
        arrival_time: Optional[datetime] = None,
        allowed_transit_modes: Optional[List[str]] = None,
        route_modifiers: Optional[RouteModifiersInput] = None,
        compute_alternatives: bool = True,
    ) -> List[Dict[str, Any]]:
        ...
