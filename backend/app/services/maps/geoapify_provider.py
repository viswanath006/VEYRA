from datetime import datetime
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


def _encode_polyline(coords: List[List[float]]) -> str:
    """Encode a list of [lon, lat] GeoJSON coordinates into a Google encoded polyline."""
    result: List[str] = []
    prev_lat = 0
    prev_lng = 0

    for point in coords:
        if len(point) < 2:
            continue
        lng_e5 = int(round(float(point[0]) * 1e5))
        lat_e5 = int(round(float(point[1]) * 1e5))
        for val in (lat_e5 - prev_lat, lng_e5 - prev_lng):
            v = ~(val << 1) if val < 0 else (val << 1)
            while v >= 0x20:
                result.append(chr((0x20 | (v & 0x1F)) + 63))
                v >>= 5
            result.append(chr(v + 63))
        prev_lat = lat_e5
        prev_lng = lng_e5

    return "".join(result)


class GeoapifyMapsProvider(MapsProvider):
    """Geoapify Places/Geocoding/Routing adapter implementing MapsProvider."""

    provider_name = "geoapify"
    AUTOCOMPLETE_URL = "https://api.geoapify.com/v1/geocode/autocomplete"
    PLACE_DETAILS_URL = "https://api.geoapify.com/v2/place-details"
    ROUTING_URL = "https://api.geoapify.com/v1/routing"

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
            raise MapsTimeoutError("Geoapify request timed out.") from exc
        except httpx.HTTPError as exc:
            raise MapsProviderError("Unable to reach Geoapify service.") from exc

        if response.status_code == 429:
            raise MapsRateLimitError("Geoapify rate limit exceeded.")
        if response.status_code == 400:
            raise MapsValidationError("Invalid location or routing parameters.")
        if response.status_code >= 400:
            raise MapsProviderError(f"Geoapify provider error ({response.status_code}).")
        return response.json()

    async def autocomplete_places(
        self,
        query: str,
        session_token: Optional[str] = None,
        latitude: Optional[float] = None,
        longitude: Optional[float] = None,
    ) -> List[PlaceSuggestion]:
        cleaned = query.strip()
        if len(cleaned) < 2:
            raise MapsValidationError("Search query must be at least 2 characters.")

        api_key = self._require_key()
        params: Dict[str, Any] = {
            "text": cleaned,
            "limit": 8,
            "format": "json",
            "apiKey": api_key,
        }
        if latitude is not None and longitude is not None:
            params["bias"] = f"proximity:{longitude},{latitude}"

        data = await self._request(self.AUTOCOMPLETE_URL, params)
        suggestions: List[PlaceSuggestion] = []
        for item in data.get("results", []):
            place_id = item.get("place_id")
            if not place_id:
                continue
            name = (
                item.get("name")
                or item.get("city")
                or item.get("town")
                or item.get("village")
                or item.get("address_line1")
                or item.get("formatted", "")
            )
            formatted = item.get("formatted") or name
            secondary = item.get("address_line2") or ", ".join(
                p for p in [item.get("state"), item.get("country")] if p
            )
            suggestions.append(
                PlaceSuggestion(
                    placeId=str(place_id),
                    name=str(name),
                    formattedAddress=str(formatted),
                    secondaryText=secondary or None,
                )
            )
        return suggestions

    async def get_place_details(
        self,
        place_id: str,
        session_token: Optional[str] = None,
    ) -> PlaceDetails:
        if not place_id.strip():
            raise MapsValidationError("place_id is required.")

        api_key = self._require_key()
        data = await self._request(
            self.PLACE_DETAILS_URL,
            {"id": place_id.strip(), "apiKey": api_key},
        )
        features = data.get("features") or []
        if not features:
            raise MapsProviderError("Place not found in Geoapify.", status_code=404, code="PLACE_NOT_FOUND")

        props = features[0].get("properties", {})
        coords = features[0].get("geometry", {}).get("coordinates", [])
        lon = float(props.get("lon", coords[0] if len(coords) > 0 else 0.0))
        lat = float(props.get("lat", coords[1] if len(coords) > 1 else 0.0))
        name = (
            props.get("name")
            or props.get("city")
            or props.get("address_line1")
            or props.get("formatted")
            or "Selected Location"
        )
        formatted = props.get("formatted") or name
        return PlaceDetails(
            placeId=str(props.get("place_id") or place_id),
            name=str(name),
            formattedAddress=str(formatted),
            latitude=lat,
            longitude=lon,
        )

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
        api_key = self._require_key()
        mode_upper = travel_mode.upper()
        if mode_upper == "DRIVE":
            geo_mode = "drive"
        elif mode_upper == "TRANSIT":
            if allowed_transit_modes and "BUS" in allowed_transit_modes:
                geo_mode = "bus"
            else:
                geo_mode = "approximated_transit"
        else:
            geo_mode = "drive"

        params: Dict[str, Any] = {
            "waypoints": f"{origin.latitude},{origin.longitude}|{destination.latitude},{destination.longitude}",
            "mode": geo_mode,
            "apiKey": api_key,
        }
        if route_modifiers:
            avoids: List[str] = []
            if route_modifiers.avoidTolls:
                avoids.append("tolls")
            if route_modifiers.avoidHighways:
                avoids.append("highways")
            if route_modifiers.avoidFerries:
                avoids.append("ferries")
            if avoids:
                params["avoid"] = "|".join(avoids)

        data = await self._request(self.ROUTING_URL, params)
        features = data.get("features") or []
        if not features:
            if geo_mode == "approximated_transit":
                raise NoRouteFoundError(
                    "Live train schedules are unavailable for this corridor via the current routing provider."
                )
            raise NoRouteFoundError("No route found between the selected locations.")

        routes_out: List[Dict[str, Any]] = []
        for feat in features:
            props = feat.get("properties", {})
            geom = feat.get("geometry", {})
            raw_coords = geom.get("coordinates", [])
            flat_coords: List[List[float]] = []
            if geom.get("type") == "MultiLineString":
                for line in raw_coords:
                    flat_coords.extend(line)
            elif geom.get("type") == "LineString":
                flat_coords = raw_coords

            distance_m = int(round(float(props.get("distance", 0))))
            duration_s = int(round(float(props.get("time", 0))))
            encoded = _encode_polyline(flat_coords) if flat_coords else ""

            routes_out.append(
                {
                    "description": f"Geoapify {geo_mode.title()} Route",
                    "distanceMeters": distance_m,
                    "duration": f"{duration_s}s",
                    "staticDuration": f"{duration_s}s",
                    "polyline": {"encodedPolyline": encoded} if encoded else {},
                    "legs": [
                        {
                            "distanceMeters": distance_m,
                            "duration": f"{duration_s}s",
                            "steps": [],
                        }
                    ],
                }
            )

        return routes_out
