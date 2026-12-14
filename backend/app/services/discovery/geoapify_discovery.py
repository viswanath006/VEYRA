from typing import Any, Dict, List, Optional, Tuple

import httpx

from app.core.config import get_settings
from app.services.discovery.discovery_provider import DiscoveryProvider
from app.services.maps.base_provider import (
    MapsConfigurationError,
    MapsProviderError,
    MapsRateLimitError,
    MapsTimeoutError,
)

_GOOGLE_TO_GEOAPIFY_CATEGORY = {
    "natural_feature": "natural",
    "park": "leisure.park",
    "national_park": "national_park",
    "hiking_area": "sport.climbing,natural",
    "campground": "camping",
    "fort": "heritage,tourism.sights",
    "museum": "entertainment.museum",
    "historical_landmark": "heritage,tourism.sights",
    "monument": "heritage,tourism.sights",
    "beach": "beach",
    "restaurant": "catering.restaurant",
    "cafe": "catering.cafe",
    "shopping_mall": "commercial.shopping_mall",
    "market": "commercial.marketplace",
    "tourist_attraction": "tourism.attraction,tourism.sights",
}


class GeoapifyDiscoveryProvider(DiscoveryProvider):
    """Geoapify Places / Place Details adapter implementing DiscoveryProvider."""

    provider_name = "geoapify"
    PLACES_URL = "https://api.geoapify.com/v2/places"
    GEOCODE_SEARCH_URL = "https://api.geoapify.com/v1/geocode/search"
    PLACE_DETAILS_URL = "https://api.geoapify.com/v2/place-details"

    def __init__(self) -> None:
        self.settings = get_settings()

    def _require_key(self) -> str:
        if not self.settings.is_geoapify_configured:
            raise MapsConfigurationError("Geoapify API key is not configured.")
        return self.settings.GEOAPIFY_API_KEY

    async def _request(self, url: str, params: Dict[str, Any]) -> Dict[str, Any]:
        try:
            async with httpx.AsyncClient(
                timeout=self.settings.MAPS_REQUEST_TIMEOUT_SECONDS
            ) as client:
                response = await client.get(url, params=params)
        except httpx.TimeoutException as exc:
            raise MapsTimeoutError("Geoapify discovery request timed out.") from exc
        except httpx.HTTPError as exc:
            raise MapsProviderError("Unable to reach Geoapify discovery service.") from exc

        if response.status_code == 429:
            raise MapsRateLimitError("Geoapify rate limit exceeded.")
        if response.status_code >= 400:
            raise MapsProviderError(f"Geoapify discovery error ({response.status_code}).")
        return response.json()

    @staticmethod
    def _feature_to_place_raw(feat: Dict[str, Any]) -> Dict[str, Any]:
        props = feat.get("properties", {})
        coords = feat.get("geometry", {}).get("coordinates", [])
        lon = props.get("lon", coords[0] if len(coords) > 0 else 0.0)
        lat = props.get("lat", coords[1] if len(coords) > 1 else 0.0)
        cats = props.get("categories") or []
        primary = cats[0] if cats else "tourism.sights"
        name = (
            props.get("name")
            or props.get("address_line1")
            or props.get("formatted")
            or "Point of Interest"
        )
        return {
            "id": str(props.get("place_id") or ""),
            "displayName": {"text": str(name)},
            "formattedAddress": str(props.get("formatted") or name),
            "location": {"latitude": float(lat), "longitude": float(lon)},
            "primaryType": str(primary),
            "primaryTypeDisplayName": {"text": str(primary).split(".")[-1].replace("_", " ").title()},
            "types": [str(c) for c in cats],
            "websiteUri": props.get("website"),
        }

    async def search_nearby_raw(
        self,
        latitude: float,
        longitude: float,
        radius_meters: int,
        included_types: Optional[List[str]] = None,
        max_result_count: int = 20,
    ) -> Dict[str, Any]:
        api_key = self._require_key()
        mapped: List[str] = []
        for t in included_types or ["tourist_attraction"]:
            mapped.append(_GOOGLE_TO_GEOAPIFY_CATEGORY.get(t, "tourism.sights,tourism.attraction"))
        categories = ",".join(dict.fromkeys(mapped))

        data = await self._request(
            self.PLACES_URL,
            {
                "categories": categories,
                "filter": f"circle:{longitude},{latitude},{max(500, min(radius_meters, 50000))}",
                "bias": f"proximity:{longitude},{latitude}",
                "limit": min(max_result_count, 20),
                "apiKey": api_key,
            },
        )
        places = [
            self._feature_to_place_raw(f)
            for f in data.get("features", [])
            if f.get("properties", {}).get("place_id")
        ]
        return {"places": places}

    async def search_text_raw(
        self,
        text_query: str,
        latitude: Optional[float] = None,
        longitude: Optional[float] = None,
        radius_meters: Optional[int] = None,
        included_type: Optional[str] = None,
        page_token: Optional[str] = None,
        page_size: int = 20,
    ) -> Dict[str, Any]:
        api_key = self._require_key()
        params: Dict[str, Any] = {
            "text": text_query,
            "limit": min(page_size, 20),
            "apiKey": api_key,
        }
        if latitude is not None and longitude is not None:
            params["bias"] = f"proximity:{longitude},{latitude}"

        data = await self._request(self.GEOCODE_SEARCH_URL, params)
        places = [
            self._feature_to_place_raw(f)
            for f in data.get("features", [])
            if f.get("properties", {}).get("place_id")
        ]
        return {"places": places}

    async def get_place_details_raw(self, place_id: str) -> Dict[str, Any]:
        api_key = self._require_key()
        data = await self._request(
            self.PLACE_DETAILS_URL,
            {"id": place_id, "apiKey": api_key},
        )
        features = data.get("features") or []
        if not features:
            raise MapsProviderError("Place not found.", status_code=404, code="PLACE_NOT_FOUND")
        return self._feature_to_place_raw(features[0])

    async def fetch_photo_bytes(
        self,
        photo_name: str,
        max_width_px: int = 900,
    ) -> Tuple[bytes, str]:
        raise MapsProviderError(
            "Place photos are unavailable when using Geoapify.",
            status_code=404,
            code="PHOTO_NOT_AVAILABLE",
        )
