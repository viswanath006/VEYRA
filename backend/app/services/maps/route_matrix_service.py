from dataclasses import dataclass
from typing import Dict, List, Optional, Tuple
import httpx
from app.core.config import get_settings
from app.schemas.maps import LocationPoint
from app.services.maps.route_normalizer import format_duration, parse_google_duration

ROUTE_MATRIX_URL = "https://routes.googleapis.com/distanceMatrix/v2:computeRouteMatrix"
ROUTE_MATRIX_FIELD_MASK = "originIndex,destinationIndex,duration,distanceMeters,status,condition"
MAX_MATRIX_ELEMENTS = 100


@dataclass
class MatrixLegEstimate:
    origin_index: int
    destination_index: int
    distance_meters: Optional[int]
    duration_seconds: Optional[int]
    duration_formatted: Optional[str]
    status: str  # "available" | "unavailable"


def map_local_transport_to_google_mode(local_transport: str) -> str:
    if local_transport == "walking":
        return "WALK"
    if local_transport == "public_transit":
        return "TRANSIT"
    return "DRIVE"


class RouteMatrixService:
    """Bounded Google Routes API Compute Route Matrix client."""

    async def compute_matrix(
        self,
        origins: List[LocationPoint],
        destinations: List[LocationPoint],
        local_transport: str = "mixed",
    ) -> Dict[Tuple[int, int], MatrixLegEstimate]:
        if not origins or not destinations:
            return {}

        if len(origins) * len(destinations) > MAX_MATRIX_ELEMENTS:
            raise ValueError(
                f"Route matrix request exceeds maximum element limit ({MAX_MATRIX_ELEMENTS})."
            )

        settings = get_settings()
        if not settings.is_google_maps_configured:
            return {}

        travel_mode = map_local_transport_to_google_mode(local_transport)
        headers = {
            "Content-Type": "application/json",
            "X-Goog-Api-Key": settings.GOOGLE_MAPS_SERVER_API_KEY,
            "X-Goog-FieldMask": ROUTE_MATRIX_FIELD_MASK,
        }

        body = {
            "origins": [
                {
                    "waypoint": (
                        {"placeId": p.placeId}
                        if p.placeId
                        else {
                            "location": {
                                "latLng": {
                                    "latitude": p.latitude,
                                    "longitude": p.longitude,
                                }
                            }
                        }
                    )
                }
                for p in origins
            ],
            "destinations": [
                {
                    "waypoint": (
                        {"placeId": p.placeId}
                        if p.placeId
                        else {
                            "location": {
                                "latLng": {
                                    "latitude": p.latitude,
                                    "longitude": p.longitude,
                                }
                            }
                        }
                    )
                }
                for p in destinations
            ],
            "travelMode": travel_mode,
        }

        try:
            async with httpx.AsyncClient(
                timeout=httpx.Timeout(settings.MAPS_REQUEST_TIMEOUT_SECONDS)
            ) as client:
                resp = await client.post(ROUTE_MATRIX_URL, headers=headers, json=body)
            if resp.status_code >= 400:
                return {}
            elements = resp.json()
            if not isinstance(elements, list):
                return {}
        except Exception:
            return {}

        results: Dict[Tuple[int, int], MatrixLegEstimate] = {}
        for item in elements:
            o_idx = item.get("originIndex")
            d_idx = item.get("destinationIndex")
            if o_idx is None or d_idx is None:
                continue

            condition = item.get("condition")
            dur_sec = parse_google_duration(item.get("duration"))
            dist_m = item.get("distanceMeters")

            if condition == "ROUTE_EXISTS" and dur_sec is not None:
                results[(o_idx, d_idx)] = MatrixLegEstimate(
                    origin_index=o_idx,
                    destination_index=d_idx,
                    distance_meters=dist_m,
                    duration_seconds=dur_sec,
                    duration_formatted=format_duration(dur_sec),
                    status="available",
                )
            else:
                results[(o_idx, d_idx)] = MatrixLegEstimate(
                    origin_index=o_idx,
                    destination_index=d_idx,
                    distance_meters=None,
                    duration_seconds=None,
                    duration_formatted=None,
                    status="unavailable",
                )

        return results
