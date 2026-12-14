from datetime import datetime, timezone
from typing import Any, Dict, List, Optional
import httpx
from app.core.config import get_settings
from app.schemas.maps import (
    LocationPoint,
    PlaceDetails,
    PlaceSuggestion,
    RouteModifiersInput,
)
from app.services.maps.base_provider import (
    MapsConfigurationError,
    MapsProvider,
    MapsProviderError,
    MapsRateLimitError,
    MapsTimeoutError,
    MapsValidationError,
    NoRouteFoundError,
)

PLACES_AUTOCOMPLETE_URL = "https://places.googleapis.com/v1/places:autocomplete"
PLACES_DETAILS_BASE_URL = "https://places.googleapis.com/v1/places"
ROUTES_COMPUTE_URL = "https://routes.googleapis.com/directions/v2:computeRoutes"

DRIVE_FIELD_MASK = ",".join(
    [
        "routes.duration",
        "routes.staticDuration",
        "routes.distanceMeters",
        "routes.description",
        "routes.polyline.encodedPolyline",
        "routes.legs.distanceMeters",
        "routes.legs.duration",
        "routes.legs.staticDuration",
        "routes.legs.startLocation",
        "routes.legs.endLocation",
        "routes.legs.steps.distanceMeters",
        "routes.legs.steps.staticDuration",
        "routes.legs.steps.navigationInstruction",
        "routes.legs.steps.travelMode",
    ]
)

TRANSIT_FIELD_MASK = ",".join(
    [
        DRIVE_FIELD_MASK,
        "routes.legs.steps.transitDetails",
    ]
)


class GoogleMapsProvider(MapsProvider):
    """Google Maps Platform provider using Places API (New) and Routes API v2."""

    provider_name = "google_maps"

    def _get_api_key(self) -> str:
        settings = get_settings()
        if not settings.is_google_maps_configured:
            raise MapsConfigurationError(
                "Google Maps server API key is not configured. Set GOOGLE_MAPS_SERVER_API_KEY in backend/.env."
            )
        return settings.GOOGLE_MAPS_SERVER_API_KEY

    async def _request_with_retry(
        self,
        method: str,
        url: str,
        headers: Dict[str, str],
        json_body: Optional[Dict[str, Any]] = None,
        params: Optional[Dict[str, str]] = None,
    ) -> Dict[str, Any]:
        settings = get_settings()
        timeout = httpx.Timeout(settings.MAPS_REQUEST_TIMEOUT_SECONDS)

        last_exc: Optional[Exception] = None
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
                    raise MapsRateLimitError()
                if response.status_code in (401, 403):
                    raise MapsProviderError(
                        "Google Maps API access denied. Verify API key restrictions and enabled APIs.",
                        status_code=502,
                        code="MAPS_AUTH_ERROR",
                    )
                if response.status_code == 400:
                    raise MapsValidationError(
                        "Invalid location or routing parameters supplied to Maps provider."
                    )
                if response.status_code == 404:
                    raise MapsValidationError("Requested place identifier was not found.")
                if response.status_code >= 400:
                    raise MapsProviderError(
                        f"Maps provider returned an unexpected error (HTTP {response.status_code})."
                    )

                try:
                    return response.json()
                except ValueError as exc:
                    raise MapsProviderError("Received malformed response from Maps provider.") from exc

            except httpx.TimeoutException as exc:
                last_exc = exc
                if attempt == 0:
                    continue
                raise MapsTimeoutError() from exc
            except httpx.RequestError as exc:
                last_exc = exc
                if attempt == 0:
                    continue
                raise MapsProviderError("Unable to reach Maps provider.") from exc

        raise MapsProviderError("Maps provider request failed.") from last_exc

    async def autocomplete_places(
        self,
        query: str,
        session_token: Optional[str] = None,
        latitude: Optional[float] = None,
        longitude: Optional[float] = None,
    ) -> List[PlaceSuggestion]:
        api_key = self._get_api_key()
        headers = {
            "Content-Type": "application/json",
            "X-Goog-Api-Key": api_key,
            "X-Goog-FieldMask": ",".join(
                [
                    "suggestions.placePrediction.placeId",
                    "suggestions.placePrediction.text.text",
                    "suggestions.placePrediction.structuredFormat.mainText.text",
                    "suggestions.placePrediction.structuredFormat.secondaryText.text",
                ]
            ),
        }

        body: Dict[str, Any] = {"input": query.strip()}
        if session_token:
            body["sessionToken"] = session_token
        if latitude is not None and longitude is not None:
            body["locationBias"] = {
                "circle": {
                    "center": {"latitude": latitude, "longitude": longitude},
                    "radius": 50000.0,
                }
            }

        data = await self._request_with_retry("POST", PLACES_AUTOCOMPLETE_URL, headers, json_body=body)
        suggestions_raw = data.get("suggestions") or []

        results: List[PlaceSuggestion] = []
        for item in suggestions_raw:
            pred = item.get("placePrediction")
            if not pred or not pred.get("placeId"):
                continue
            structured = pred.get("structuredFormat") or {}
            main_text = (structured.get("mainText") or {}).get("text")
            secondary_text = (structured.get("secondaryText") or {}).get("text")
            full_text = (pred.get("text") or {}).get("text") or main_text or ""

            results.append(
                PlaceSuggestion(
                    placeId=pred["placeId"],
                    name=main_text or full_text,
                    formattedAddress=full_text,
                    secondaryText=secondary_text,
                )
            )
        return results

    async def get_place_details(
        self,
        place_id: str,
        session_token: Optional[str] = None,
    ) -> PlaceDetails:
        api_key = self._get_api_key()
        headers = {
            "X-Goog-Api-Key": api_key,
            "X-Goog-FieldMask": "id,displayName,formattedAddress,location",
        }
        params = {"sessionToken": session_token} if session_token else None
        url = f"{PLACES_DETAILS_BASE_URL}/{place_id}"

        data = await self._request_with_retry("GET", url, headers, params=params)
        location = data.get("location") or {}
        lat = location.get("latitude")
        lng = location.get("longitude")
        if lat is None or lng is None:
            raise MapsProviderError("Place details did not include valid coordinates.")

        display_name = (data.get("displayName") or {}).get("text") or data.get("formattedAddress") or place_id
        return PlaceDetails(
            placeId=data.get("id") or place_id,
            name=display_name,
            formattedAddress=data.get("formattedAddress") or display_name,
            latitude=float(lat),
            longitude=float(lng),
        )

    def _build_waypoint(self, point: LocationPoint) -> Dict[str, Any]:
        if point.placeId:
            return {"placeId": point.placeId}
        return {
            "location": {
                "latLng": {
                    "latitude": point.latitude,
                    "longitude": point.longitude,
                }
            }
        }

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
        api_key = self._get_api_key()
        field_mask = TRANSIT_FIELD_MASK if travel_mode == "TRANSIT" else DRIVE_FIELD_MASK

        headers = {
            "Content-Type": "application/json",
            "X-Goog-Api-Key": api_key,
            "X-Goog-FieldMask": field_mask,
        }

        body: Dict[str, Any] = {
            "origin": self._build_waypoint(origin),
            "destination": self._build_waypoint(destination),
            "travelMode": travel_mode,
            "computeAlternativeRoutes": compute_alternatives,
            "units": "METRIC",
            "languageCode": "en",
        }

        if departure_time is not None:
            body["departureTime"] = (
                departure_time.astimezone(timezone.utc).isoformat().replace("+00:00", "Z")
            )
        if arrival_time is not None and travel_mode == "TRANSIT":
            body["arrivalTime"] = (
                arrival_time.astimezone(timezone.utc).isoformat().replace("+00:00", "Z")
            )

        if travel_mode == "DRIVE":
            body["routingPreference"] = (
                "TRAFFIC_AWARE" if departure_time is not None else "TRAFFIC_UNAWARE"
            )
            if route_modifiers is not None:
                body["routeModifiers"] = {
                    "avoidTolls": route_modifiers.avoidTolls,
                    "avoidHighways": route_modifiers.avoidHighways,
                    "avoidFerries": route_modifiers.avoidFerries,
                }

        if travel_mode == "TRANSIT" and allowed_transit_modes:
            body["transitPreferences"] = {
                "allowedTravelModes": allowed_transit_modes,
            }

        data = await self._request_with_retry("POST", ROUTES_COMPUTE_URL, headers, json_body=body)
        routes = data.get("routes") or []
        if not routes:
            raise NoRouteFoundError()
        return routes
