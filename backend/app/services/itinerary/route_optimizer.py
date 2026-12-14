from typing import List
from app.schemas.discovery import Place
from app.schemas.itinerary import ScheduledTravelLeg
from app.schemas.maps import LocationPoint
from app.services.maps.route_matrix_service import (
    RouteMatrixService,
    map_local_transport_to_google_mode,
)


class RouteOptimizer:
    """Calculates consecutive travel legs between ordered attractions using RouteMatrixService."""

    def __init__(self, matrix_service: RouteMatrixService | None = None):
        self.matrix_service = matrix_service or RouteMatrixService()

    async def compute_consecutive_legs(
        self,
        places: List[Place],
        local_transport: str,
    ) -> List[ScheduledTravelLeg | None]:
        """
        Returns a list of length len(places) where index 0 is None (no previous activity)
        and index i > 0 is the ScheduledTravelLeg from places[i-1] to places[i].
        """
        if not places:
            return []

        legs: List[ScheduledTravelLeg | None] = [None]
        if len(places) == 1:
            return legs

        valid_points: List[LocationPoint] = []
        for p in places:
            if p.latitude is not None and p.longitude is not None:
                valid_points.append(
                    LocationPoint(
                        placeId=p.placeId,
                        name=p.name,
                        latitude=p.latitude,
                        longitude=p.longitude,
                    )
                )

        matrix = {}
        if len(valid_points) == len(places) and len(valid_points) <= 10:
            matrix = await self.matrix_service.compute_matrix(
                origins=valid_points,
                destinations=valid_points,
                local_transport=local_transport,
            )

        google_mode = map_local_transport_to_google_mode(local_transport)

        for idx in range(1, len(places)):
            prev_p = places[idx - 1]
            curr_p = places[idx]
            est = matrix.get((idx - 1, idx))

            if est and est.status == "available":
                dist_km = (
                    round(est.distance_meters / 1000.0, 2)
                    if est.distance_meters is not None
                    else None
                )
                legs.append(
                    ScheduledTravelLeg(
                        fromPlaceId=prev_p.placeId,
                        fromName=prev_p.name,
                        toPlaceId=curr_p.placeId,
                        toName=curr_p.name,
                        travelMode=google_mode,
                        distanceMeters=est.distance_meters,
                        distanceKilometers=dist_km,
                        durationSeconds=est.duration_seconds,
                        durationFormatted=est.duration_formatted,
                        status="available",
                    )
                )
            else:
                legs.append(
                    ScheduledTravelLeg(
                        fromPlaceId=prev_p.placeId,
                        fromName=prev_p.name,
                        toPlaceId=curr_p.placeId,
                        toName=curr_p.name,
                        travelMode=google_mode,
                        status="unavailable",
                        note="Travel time unavailable; verify local transit/route manually.",
                    )
                )

        return legs
