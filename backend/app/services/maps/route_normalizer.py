from datetime import datetime, timezone
from typing import Any, Dict, List, Literal, Optional
import uuid
from app.schemas.maps import (
    LocationPoint,
    NormalizedRoute,
    RouteLeg,
    RouteStep,
    TransitDetailsSummary,
    TransitLineInfo,
    TransitStepDetails,
    UserTransportMode,
)

TRAIN_VEHICLE_TYPES = {
    "TRAIN",
    "RAIL",
    "HEAVY_RAIL",
    "COMMUTER_TRAIN",
    "HIGH_SPEED_TRAIN",
    "LONG_DISTANCE_TRAIN",
    "SUBWAY",
    "METRO_RAIL",
    "TRAM",
    "MONORAIL",
}

BUS_VEHICLE_TYPES = {"BUS", "INTERCITY_BUS", "TROLLEYBUS", "SHARE_TAXI"}


def parse_google_duration(duration_str: Optional[str]) -> Optional[int]:
    """Parse Google Routes API duration string like '3420s' into integer seconds."""
    if not duration_str or not isinstance(duration_str, str):
        return None
    cleaned = duration_str.strip()
    if cleaned.endswith("s"):
        cleaned = cleaned[:-1]
    try:
        return int(round(float(cleaned)))
    except ValueError:
        return None


def format_duration(seconds: Optional[int]) -> Optional[str]:
    """Format duration seconds into a concise human-readable string."""
    if seconds is None or seconds < 0:
        return None
    total_minutes = round(seconds / 60)
    if total_minutes < 1:
        return "< 1m"
    hours, minutes = divmod(total_minutes, 60)
    if hours == 0:
        return f"{minutes}m"
    if minutes == 0:
        return f"{hours}h"
    return f"{hours}h {minutes}m"


def _classify_effective_transit(
    vehicle_types: List[str],
) -> Optional[Literal["bus", "train", "mixed_public_transit"]]:
    if not vehicle_types:
        return None

    has_bus = any(vt in BUS_VEHICLE_TYPES for vt in vehicle_types)
    has_train = any(vt in TRAIN_VEHICLE_TYPES for vt in vehicle_types)
    has_other = any(
        vt not in BUS_VEHICLE_TYPES and vt not in TRAIN_VEHICLE_TYPES
        for vt in vehicle_types
    )

    if (has_bus and has_train) or has_other:
        return "mixed_public_transit"
    if has_bus:
        return "bus"
    if has_train:
        return "train"
    return "mixed_public_transit"


def _extract_location(loc_wrapper: Optional[Dict[str, Any]]) -> Optional[LocationPoint]:
    if not loc_wrapper:
        return None
    lat_lng = loc_wrapper.get("latLng") or loc_wrapper
    lat = lat_lng.get("latitude")
    lng = lat_lng.get("longitude")
    if lat is None or lng is None:
        return None
    return LocationPoint(latitude=float(lat), longitude=float(lng))


def normalize_google_route(
    raw_route: Dict[str, Any],
    requested_mode: UserTransportMode,
    travel_mode: str,
    provider_name: str,
    is_schedule_based: bool,
    schedule_notice: Optional[str] = None,
) -> NormalizedRoute:
    """Normalize a single Google Routes API v2 route object into NormalizedRoute."""
    distance_meters = raw_route.get("distanceMeters")
    distance_km = (
        round(distance_meters / 1000.0, 2) if distance_meters is not None else None
    )

    duration_seconds = parse_google_duration(raw_route.get("duration"))
    static_duration_seconds = parse_google_duration(raw_route.get("staticDuration"))

    polyline_obj = raw_route.get("polyline") or {}
    encoded_polyline = polyline_obj.get("encodedPolyline")

    raw_legs = raw_route.get("legs") or []
    normalized_legs: List[RouteLeg] = []
    all_steps: List[RouteStep] = []

    vehicle_types_seen: List[str] = []
    walking_segments = 0
    transit_segments = 0
    boarding_stop: Optional[str] = None
    arrival_stop: Optional[str] = None
    first_departure_time: Optional[str] = None
    last_arrival_time: Optional[str] = None

    step_counter = 0
    for leg_idx, raw_leg in enumerate(raw_legs):
        leg_dist = raw_leg.get("distanceMeters")
        leg_dur = parse_google_duration(raw_leg.get("duration"))
        leg_static_dur = parse_google_duration(raw_leg.get("staticDuration"))

        leg_steps: List[RouteStep] = []
        for raw_step in raw_leg.get("steps") or []:
            step_mode = raw_step.get("travelMode") or travel_mode
            step_dist = raw_step.get("distanceMeters")
            step_dur = parse_google_duration(raw_step.get("staticDuration"))
            nav_instr = (raw_step.get("navigationInstruction") or {}).get("instructions")

            if step_mode == "WALK":
                walking_segments += 1

            step_transit: Optional[TransitStepDetails] = None
            raw_transit = raw_step.get("transitDetails")
            if raw_transit:
                transit_segments += 1
                stop_details = raw_transit.get("stopDetails") or {}
                dep_stop_name = (stop_details.get("departureStop") or {}).get("name")
                arr_stop_name = (stop_details.get("arrivalStop") or {}).get("name")
                dep_time = stop_details.get("departureTime")
                arr_time = stop_details.get("arrivalTime")

                if boarding_stop is None and dep_stop_name:
                    boarding_stop = dep_stop_name
                if arr_stop_name:
                    arrival_stop = arr_stop_name
                if first_departure_time is None and dep_time:
                    first_departure_time = dep_time
                if arr_time:
                    last_arrival_time = arr_time

                raw_line = raw_transit.get("transitLine") or {}
                vehicle = raw_line.get("vehicle") or {}
                vehicle_type = vehicle.get("type")
                if vehicle_type and vehicle_type not in vehicle_types_seen:
                    vehicle_types_seen.append(vehicle_type)

                agencies = raw_line.get("agencies") or []
                agency_name = agencies[0].get("name") if agencies else None

                line_info = TransitLineInfo(
                    name=raw_line.get("name"),
                    shortName=raw_line.get("nameShort"),
                    vehicleType=vehicle_type,
                    vehicleName=(vehicle.get("name") or {}).get("text"),
                    agencyName=agency_name,
                )

                step_transit = TransitStepDetails(
                    departureStop=dep_stop_name,
                    arrivalStop=arr_stop_name,
                    departureTime=dep_time,
                    arrivalTime=arr_time,
                    stopCount=raw_transit.get("stopCount"),
                    headsign=raw_transit.get("headsign"),
                    line=line_info,
                )

            step_obj = RouteStep(
                stepIndex=step_counter,
                travelMode=step_mode,
                instruction=nav_instr,
                distanceMeters=step_dist,
                durationSeconds=step_dur,
                durationFormatted=format_duration(step_dur),
                transitDetails=step_transit,
            )
            leg_steps.append(step_obj)
            all_steps.append(step_obj)
            step_counter += 1

        normalized_legs.append(
            RouteLeg(
                legIndex=leg_idx,
                distanceMeters=leg_dist,
                distanceKilometers=(
                    round(leg_dist / 1000.0, 2) if leg_dist is not None else None
                ),
                durationSeconds=leg_dur,
                durationFormatted=format_duration(leg_dur),
                staticDurationSeconds=leg_static_dur,
                startLocation=_extract_location(raw_leg.get("startLocation")),
                endLocation=_extract_location(raw_leg.get("endLocation")),
                steps=leg_steps,
            )
        )

    effective_transit = (
        _classify_effective_transit(vehicle_types_seen)
        if travel_mode == "TRANSIT"
        else None
    )

    transit_summary: Optional[TransitDetailsSummary] = None
    if travel_mode == "TRANSIT":
        transit_summary = TransitDetailsSummary(
            transfers=max(0, transit_segments - 1),
            walkingSegments=walking_segments,
            transitSegments=transit_segments,
            boardingStop=boarding_stop,
            arrivalStop=arrival_stop,
            vehicleTypes=vehicle_types_seen,
            isMixedTransit=(effective_transit == "mixed_public_transit"),
        )

    return NormalizedRoute(
        routeId=str(uuid.uuid4()),
        travelMode=travel_mode,
        requestedMode=requested_mode,
        effectiveTransitType=effective_transit,
        isScheduleBased=is_schedule_based,
        scheduleNotice=schedule_notice,
        summary=raw_route.get("description"),
        distanceMeters=distance_meters,
        distanceKilometers=distance_km,
        durationSeconds=duration_seconds,
        durationFormatted=format_duration(duration_seconds),
        staticDurationSeconds=static_duration_seconds,
        encodedPolyline=encoded_polyline,
        legs=normalized_legs,
        steps=all_steps,
        departureTime=first_departure_time,
        arrivalTime=last_arrival_time,
        transitDetails=transit_summary,
        provider=provider_name,
        computedAt=datetime.now(timezone.utc).isoformat(),
    )
