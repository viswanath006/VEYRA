from typing import Any, Dict, List, Optional, Tuple
import httpx
from app.core.config import get_settings
from app.services.discovery.discovery_provider import DiscoveryProvider
from app.services.maps.base_provider import (
    MapsConfigurationError,
    MapsProviderError,
    MapsRateLimitError,
    MapsTimeoutError,
    MapsValidationError,
)

PLACES_NEARBY_URL = "https://places.googleapis.com/v1/places:searchNearby"
PLACES_TEXT_URL = "https://places.googleapis.com/v1/places:searchText"
PLACES_BASE_URL = "https://places.googleapis.com/v1/places"
PLACES_MEDIA_BASE = "https://places.googleapis.com/v1"

SEARCH_COMMON_FIELDS = [
    "places.id",
    "places.displayName",
    "places.formattedAddress",
    "places.location",
    "places.primaryType",
    "places.primaryTypeDisplayName",
    "places.types",
    "places.rating",
    "places.userRatingCount",
    "places.priceLevel",
    "places.businessStatus",
    "places.photos",
]

NEARBY_FIELD_MASK = ",".join(SEARCH_COMMON_FIELDS)
TEXT_FIELD_MASK = ",".join([*SEARCH_COMMON_FIELDS, "nextPageToken"])

DETAILS_FIELD_MASK = ",".join(
    [
        "id",
        "displayName",
        "formattedAddress",
        "location",
        "primaryType",
        "primaryTypeDisplayName",
        "types",
        "rating",
        "userRatingCount",
        "priceLevel",
        "businessStatus",
        "editorialSummary",
        "currentOpeningHours",
        "regularOpeningHours",
        "websiteUri",
        "googleMapsUri",
        "photos",
    ]
)


class GooglePlacesDiscoveryProvider(DiscoveryProvider):
    """Google Places API (New) discovery provider."""

    provider_name = "google_places"

    def _get_api_key(self) -> str:
        settings = get_settings()
        if not settings.is_google_maps_configured:
            raise MapsConfigurationError(
                "Google Maps server API key is not configured. Set GOOGLE_MAPS_SERVER_API_KEY in backend/.env."
            )
        return settings.GOOGLE_MAPS_SERVER_API_KEY

    async def _request_json(
        self,
        method: str,
        url: str,
        headers: Dict[str, str],
        json_body: Optional[Dict[str, Any]] = None,
        params: Optional[Dict[str, str]] = None,
    ) -> Dict[str, Any]:
        settings = get_settings()
        timeout = httpx.Timeout(settings.MAPS_REQUEST_TIMEOUT_SECONDS)

        for attempt in range(2):
            try:
                async with httpx.AsyncClient(timeout=timeout) as client:
                    response = await client.request(
                        method=method,
                        url=url,
                        headers=headers,
                        json=json_body,
                        params=params,
                    )
                if response.status_code in (502, 503, 504) and attempt == 0:
                    continue

                if response.status_code == 429:
                    raise MapsRateLimitError("Places API quota or rate limit exceeded.")
                if response.status_code in (401, 403):
                    raise MapsProviderError(
                        "Google Places API access denied. Verify API key permissions.",
                        status_code=502,
                        code="PLACES_AUTH_ERROR",
                    )
                if response.status_code == 400:
                    raise MapsValidationError("Invalid search parameters for Places API.")
                if response.status_code == 404:
                    raise MapsValidationError("Place was not found.")
                if response.status_code >= 400:
                    raise MapsProviderError(
                        f"Places API returned HTTP {response.status_code}."
                    )

                try:
                    return response.json()
                except ValueError as exc:
                    raise MapsProviderError("Malformed JSON returned by Places API.") from exc

            except httpx.TimeoutException as exc:
                if attempt == 0:
                    continue
                raise MapsTimeoutError("Places API request timed out.") from exc
            except httpx.RequestError as exc:
                if attempt == 0:
                    continue
                raise MapsProviderError("Unable to reach Google Places API.") from exc

        raise MapsProviderError("Google Places API request failed.")

    async def search_nearby_raw(
        self,
        latitude: float,
        longitude: float,
        radius_meters: int,
        included_types: Optional[List[str]] = None,
        max_result_count: int = 20,
    ) -> Dict[str, Any]:
        api_key = self._get_api_key()
        headers = {
            "Content-Type": "application/json",
            "X-Goog-Api-Key": api_key,
            "X-Goog-FieldMask": NEARBY_FIELD_MASK,
        }
        body: Dict[str, Any] = {
            "locationRestriction": {
                "circle": {
                    "center": {"latitude": latitude, "longitude": longitude},
                    "radius": float(radius_meters),
                }
            },
            "maxResultCount": max(1, min(20, max_result_count)),
            "languageCode": "en",
            "regionCode": "IN",
        }
        if included_types:
            body["includedTypes"] = included_types

        return await self._request_json("POST", PLACES_NEARBY_URL, headers, json_body=body)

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
        api_key = self._get_api_key()
        headers = {
            "Content-Type": "application/json",
            "X-Goog-Api-Key": api_key,
            "X-Goog-FieldMask": TEXT_FIELD_MASK,
        }
        body: Dict[str, Any] = {
            "textQuery": text_query.strip(),
            "pageSize": max(1, min(20, page_size)),
            "languageCode": "en",
            "regionCode": "IN",
        }
        if latitude is not None and longitude is not None:
            body["locationBias"] = {
                "circle": {
                    "center": {"latitude": latitude, "longitude": longitude},
                    "radius": float(radius_meters or 15000),
                }
            }
        if included_type:
            body["includedType"] = included_type
        if page_token:
            body["pageToken"] = page_token

        return await self._request_json("POST", PLACES_TEXT_URL, headers, json_body=body)

    async def get_place_details_raw(self, place_id: str) -> Dict[str, Any]:
        api_key = self._get_api_key()
        headers = {
            "X-Goog-Api-Key": api_key,
            "X-Goog-FieldMask": DETAILS_FIELD_MASK,
        }
        params = {"languageCode": "en", "regionCode": "IN"}
        url = f"{PLACES_BASE_URL}/{place_id}"
        return await self._request_json("GET", url, headers, params=params)

    async def fetch_photo_bytes(
        self,
        photo_name: str,
        max_width_px: int = 900,
    ) -> Tuple[bytes, str]:
        api_key = self._get_api_key()
        settings = get_settings()
        timeout = httpx.Timeout(settings.MAPS_REQUEST_TIMEOUT_SECONDS)

        width = max(100, min(1600, max_width_px))
        url = f"{PLACES_MEDIA_BASE}/{photo_name}/media"
        params = {"maxWidthPx": str(width)}
        headers = {"X-Goog-Api-Key": api_key}

        try:
            async with httpx.AsyncClient(timeout=timeout, follow_redirects=True) as client:
                resp = await client.get(url, headers=headers, params=params)
        except httpx.TimeoutException as exc:
            raise MapsTimeoutError("Timed out fetching place photo.") from exc
        except httpx.RequestError as exc:
            raise MapsProviderError("Unable to reach Google Places media endpoint.") from exc

        if resp.status_code == 404 or resp.status_code == 400:
            raise MapsValidationError("Photo reference is expired or invalid.")
        if resp.status_code == 429:
            raise MapsRateLimitError()
        if resp.status_code >= 400:
            raise MapsProviderError("Unable to retrieve place photo.")

        content_type = resp.headers.get("content-type", "image/jpeg")
        return resp.content, content_type
