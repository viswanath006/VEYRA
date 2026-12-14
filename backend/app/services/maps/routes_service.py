from datetime import datetime, timedelta, timezone
from typing import List, Optional, Tuple
from app.schemas.maps import (
    ModeComparisonResult,
    NormalizedRoute,
    RouteCompareRequest,
    RouteComputeRequest,
    UserTransportMode,
)
from app.services.maps.base_provider import (
    MapsConfigurationError,
    MapsProvider,
    MapsProviderError,
    MapsValidationError,
    NoRouteFoundError,
)
from app.services.maps.route_normalizer import normalize_google_route

MAX_TRANSIT_SCHEDULE_DAYS = 30
PAST_GRACE_MINUTES = 5


def _map_user_mode(mode: UserTransportMode) -> Tuple[str, Optional[List[str]]]:
    if mode == "car":
        return "DRIVE", None
    if mode == "bus":
        return "TRANSIT", ["BUS"]
    if mode == "train":
        return "TRANSIT", ["TRAIN", "RAIL"]
    raise MapsValidationError(f"Unsupported transport mode: {mode}")


class RoutesService:
    """Service layer for route computation and multi-mode comparison."""

    def __init__(self, provider: MapsProvider):
        self.provider = provider

    def _validate_and_prepare_times(
        self,
        mode: UserTransportMode,
        departure_time: Optional[datetime],
        arrival_time: Optional[datetime],
    ) -> Tuple[Optional[datetime], Optional[datetime], bool, Optional[str]]:
        now_utc = datetime.now(timezone.utc)

        if departure_time is not None:
            dep_utc = departure_time.astimezone(timezone.utc)
            if dep_utc < now_utc - timedelta(minutes=PAST_GRACE_MINUTES):
                raise MapsValidationError("Departure time cannot be in the past.")

            # Transit schedule window check (Google Transit supports ~30 days ahead)
            if mode in ("bus", "train"):
                if dep_utc > now_utc + timedelta(days=MAX_TRANSIT_SCHEDULE_DAYS):
                    return (
                        None,
                        None,
                        False,
                        (
                            f"Live transit schedules are only available within {MAX_TRANSIT_SCHEDULE_DAYS} days of departure. "
                            "Showing general indicative transit routing without a live timetable."
                        ),
                    )
                return dep_utc, arrival_time, True, None

            return dep_utc, None, True, None

        if mode in ("bus", "train"):
            return (
                None,
                None,
                False,
                "Showing general transit route estimate. Select a departure date and time within 30 days for live schedules.",
            )

        return None, None, False, None

    async def compute_routes(
        self, request: RouteComputeRequest
    ) -> List[NormalizedRoute]:
        travel_mode, allowed_transit = _map_user_mode(request.mode)
        dep_time, arr_time, is_scheduled, notice = self._validate_and_prepare_times(
            request.mode, request.departureTime, request.arrivalTime
        )

        raw_routes = await self.provider.compute_routes_raw(
            origin=request.origin,
            destination=request.destination,
            travel_mode=travel_mode,
            departure_time=dep_time,
            arrival_time=arr_time,
            allowed_transit_modes=allowed_transit,
            route_modifiers=request.routeModifiers,
            compute_alternatives=request.includeAlternatives,
        )

        return [
            normalize_google_route(
                raw_route=r,
                requested_mode=request.mode,
                travel_mode=travel_mode,
                provider_name=self.provider.provider_name,
                is_schedule_based=is_scheduled,
                schedule_notice=notice,
            )
            for r in raw_routes
        ]

    async def compare_modes(
        self, request: RouteCompareRequest
    ) -> List[ModeComparisonResult]:
        results: List[ModeComparisonResult] = []
        seen: set[UserTransportMode] = set()

        for mode in request.requestedModes:
            if mode in seen:
                continue
            seen.add(mode)

            try:
                compute_req = RouteComputeRequest(
                    origin=request.origin,
                    destination=request.destination,
                    mode=mode,
                    departureTime=request.departureTime,
                    routeModifiers=request.routeModifiers,
                    includeAlternatives=True,
                )
                routes = await self.compute_routes(compute_req)
                first = routes[0] if routes else None
                results.append(
                    ModeComparisonResult(
                        mode=mode,
                        status="available",
                        isScheduleBased=first.isScheduleBased if first else False,
                        scheduleNotice=first.scheduleNotice if first else None,
                        routes=routes,
                    )
                )
            except MapsConfigurationError:
                raise
            except NoRouteFoundError:
                results.append(
                    ModeComparisonResult(
                        mode=mode,
                        status="unavailable",
                        message=f"No {mode} route is available between these locations.",
                        routes=[],
                    )
                )
            except MapsValidationError as exc:
                results.append(
                    ModeComparisonResult(
                        mode=mode,
                        status="unsupported",
                        message=exc.message,
                        routes=[],
                    )
                )
            except MapsProviderError as exc:
                results.append(
                    ModeComparisonResult(
                        mode=mode,
                        status="unavailable",
                        message=exc.message,
                        routes=[],
                    )
                )

        return results
