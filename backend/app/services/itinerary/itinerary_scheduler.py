from datetime import date, datetime
import re
from typing import Dict, List, Optional, Tuple
import uuid
from app.schemas.discovery import Place
from app.schemas.itinerary import (
    ScheduledActivity,
    ScheduledBreak,
    ScheduledDay,
    ScheduledTravelLeg,
    TripBriefRequest,
)
from app.services.ai.itinerary_schema import AIItineraryProposal, AIProposedActivity
from app.services.itinerary.attraction_selector import get_daily_capacity
from app.services.itinerary.route_optimizer import RouteOptimizer

TIME_RANGE_RE = re.compile(
    r"(\d{1,2}:\d{2}\s*(?:AM|PM)?)\s*[–\-—to]+\s*(\d{1,2}:\d{2}\s*(?:AM|PM)?)",
    re.IGNORECASE,
)


def _hhmm_to_minutes(hhmm: str) -> int:
    parts = hhmm.strip().split(":")
    return int(parts[0]) * 60 + int(parts[1])


def _minutes_to_hhmm(minutes: int) -> str:
    clamped = max(0, min(23 * 60 + 59, minutes))
    h, m = divmod(clamped, 60)
    return f"{h:02d}:{m:02d}"


def _parse_ampm_to_minutes(text: str) -> Optional[int]:
    cleaned = text.strip().upper()
    for fmt in ("%I:%M %p", "%I:%M%p", "%H:%M"):
        try:
            dt = datetime.strptime(cleaned, fmt)
            return dt.hour * 60 + dt.minute
        except ValueError:
            continue
    return None


def check_opening_hours_for_date(
    place: Place,
    iso_date: str,
    visit_start_min: int,
    visit_end_min: int,
) -> Tuple[str, Optional[str]]:
    """
    Date-aware opening hours check using regularOpeningHours.weekdayDescriptions.
    Never uses today's openNow as proof for a future date.
    Returns (status, note) where status is 'verified_open' | 'unverified' | 'conflict_warning'.
    """
    reg = place.regularOpeningHours
    if not reg or not reg.weekdayDescriptions:
        return (
            "unverified",
            "Hours unavailable; verify opening timings before departure.",
        )

    weekday_name = date.fromisoformat(iso_date).strftime("%A")
    matched_line = next(
        (
            line
            for line in reg.weekdayDescriptions
            if line.lower().startswith(weekday_name.lower())
        ),
        None,
    )
    if not matched_line:
        return (
            "unverified",
            f"Hours for {weekday_name} unavailable; verify before departure.",
        )

    lower_line = matched_line.lower()
    if "closed" in lower_line:
        return (
            "conflict_warning",
            f"Place appears closed on {weekday_name} ({matched_line}).",
        )
    if "open 24 hours" in lower_line:
        return ("verified_open", f"Open 24 hours on {weekday_name}.")

    match = TIME_RANGE_RE.search(matched_line)
    if not match:
        return (
            "unverified",
            f"Could not parse {weekday_name} hours ({matched_line}); verify manually.",
        )

    open_min = _parse_ampm_to_minutes(match.group(1))
    close_min = _parse_ampm_to_minutes(match.group(2))
    if open_min is None or close_min is None:
        return ("unverified", f"Verify {weekday_name} hours: {matched_line}")

    # Handle overnight closing (e.g. 10:00 AM - 1:00 AM)
    effective_close = close_min if close_min > open_min else close_min + 24 * 60

    if visit_start_min < open_min or visit_end_min > effective_close:
        return (
            "conflict_warning",
            f"Planned visit ({_minutes_to_hhmm(visit_start_min)}–{_minutes_to_hhmm(visit_end_min)}) "
            f"falls outside {weekday_name} hours ({matched_line}).",
        )

    return ("verified_open", f"Fits {weekday_name} hours ({matched_line}).")


class ItineraryScheduler:
    """Deterministic scheduling engine transforming AI proposals into feasible timelines."""

    def __init__(self, route_optimizer: RouteOptimizer | None = None):
        self.route_optimizer = route_optimizer or RouteOptimizer()

    def _compute_day_window(
        self,
        day_number: int,
        total_days: int,
        trip_brief: TripBriefRequest,
    ) -> Tuple[int, int, bool, bool]:
        base_start = _hhmm_to_minutes(trip_brief.sightseeingStartTime)
        base_end = _hhmm_to_minutes(trip_brief.sightseeingEndTime)
        if base_end <= base_start + 60:
            base_end = min(22 * 60, base_start + 8 * 60)

        is_arrival = day_number == 1
        is_departure = day_number == total_days

        day_start = base_start
        day_end = base_end

        if is_arrival and trip_brief.intercityDepartureTime and trip_brief.intercityDurationSeconds:
            try:
                dep_dt = datetime.fromisoformat(
                    trip_brief.intercityDepartureTime.replace("Z", "+00:00")
                )
                arrival_min = dep_dt.hour * 60 + dep_dt.minute + round(
                    trip_brief.intercityDurationSeconds / 60
                )
                # Add 60-minute transfer & unpacking buffer
                day_start = max(base_start, min(base_end - 60, arrival_min + 60))
            except ValueError:
                pass

        if is_departure and total_days > 1:
            # Reserve 120 minutes before end of day for departure transit
            day_end = max(day_start + 120, base_end - 120)

        return day_start, day_end, is_arrival, is_departure

    async def schedule_proposal(
        self,
        proposal: AIItineraryProposal,
        place_lookup: Dict[str, Place],
        trip_brief: TripBriefRequest,
    ) -> Tuple[List[ScheduledDay], List[str]]:
        total_days = len(proposal.days)
        daily_cap = get_daily_capacity(trip_brief.travelPace)
        scheduled_days: List[ScheduledDay] = []
        global_warnings: List[str] = list(proposal.warnings)

        for day_prop in proposal.days:
            day_start, day_end, is_arrival, is_departure = self._compute_day_window(
                day_prop.day_number, total_days, trip_brief
            )
            weekday_name = date.fromisoformat(day_prop.date).strftime("%A")
            day_warnings: List[str] = []

            # Bound activities to pace capacity
            raw_activities: List[AIProposedActivity] = day_prop.activities[:daily_cap]
            if len(day_prop.activities) > daily_cap:
                omitted = [
                    place_lookup[a.place_id].name
                    for a in day_prop.activities[daily_cap:]
                    if a.place_id in place_lookup
                ]
                if omitted:
                    day_warnings.append(
                        f"Trimmed {len(omitted)} attraction(s) to respect {trip_brief.travelPace} pace: {', '.join(omitted)}."
                    )

            ordered_places = [
                place_lookup[a.place_id]
                for a in raw_activities
                if a.place_id in place_lookup
            ]

            legs = await self.route_optimizer.compute_consecutive_legs(
                ordered_places, trip_brief.localTransport
            )

            cursor = day_start
            activities: List[ScheduledActivity] = []
            breaks: List[ScheduledBreak] = []
            lunch_added = False
            total_distance_km = 0.0
            has_distance = False

            for idx, prop_act in enumerate(raw_activities):
                place = place_lookup.get(prop_act.place_id)
                if not place:
                    continue

                leg: Optional[ScheduledTravelLeg] = legs[idx] if idx < len(legs) else None
                travel_min = 0
                if leg is not None:
                    if leg.status == "available" and leg.durationSeconds is not None:
                        travel_min = max(5, round(leg.durationSeconds / 60))
                        if leg.distanceKilometers is not None:
                            total_distance_km += leg.distanceKilometers
                            has_distance = True
                    else:
                        # Do not invent route duration; use minimal transition buffer and flag
                        travel_min = 15
                        day_warnings.append(
                            f"Route travel time from {leg.fromName} to {leg.toName} is unavailable; verify manually."
                        )

                cursor += travel_min

                # Insert lunch break around 12:30 - 14:00 if crossing midday
                if not lunch_added and cursor >= 12 * 60 + 15 and cursor <= 14 * 60 + 15:
                    lunch_dur = 75 if trip_brief.travelPace == "relaxed" else 60
                    if cursor + lunch_dur + 45 <= day_end:
                        breaks.append(
                            ScheduledBreak(
                                type="lunch",
                                label="Lunch & Local Dining Break",
                                startTime=_minutes_to_hhmm(cursor),
                                endTime=_minutes_to_hhmm(cursor + lunch_dur),
                                durationMinutes=lunch_dur,
                            )
                        )
                        cursor += lunch_dur
                        lunch_added = True

                visit_dur = prop_act.estimated_visit_duration_minutes
                if trip_brief.travelPace == "relaxed":
                    visit_dur = min(240, max(visit_dur, 75))
                elif trip_brief.travelPace == "packed":
                    visit_dur = min(visit_dur, 120)

                if cursor + visit_dur > day_end:
                    day_warnings.append(
                        f"Omitted '{place.name}' on Day {day_prop.day_number} because it exceeds your daily sightseeing window ({_minutes_to_hhmm(day_end)})."
                    )
                    continue

                visit_start = cursor
                visit_end = cursor + visit_dur
                hours_status, hours_note = check_opening_hours_for_date(
                    place, day_prop.date, visit_start, visit_end
                )
                if hours_status == "conflict_warning" and hours_note:
                    day_warnings.append(hours_note)

                activities.append(
                    ScheduledActivity(
                        activityId=str(uuid.uuid4()),
                        placeId=place.placeId,
                        place=place,
                        startTime=_minutes_to_hhmm(visit_start),
                        endTime=_minutes_to_hhmm(visit_end),
                        estimatedVisitDurationMinutes=visit_dur,
                        reasonForSelection=prop_act.reason_for_selection,
                        priority=prop_act.priority,
                        openingHoursStatus=hours_status,  # type: ignore[arg-type]
                        openingHoursNote=hours_note,
                        travelFromPrevious=leg,
                    )
                )
                cursor = visit_end

            # Add rest/dinner break at end of sightseeing if time remains
            if activities and cursor + 45 <= day_end:
                break_type = "dinner" if cursor >= 18 * 60 else "rest"
                break_label = (
                    "Dinner Break" if break_type == "dinner" else "Evening Rest & Refresh"
                )
                breaks.append(
                    ScheduledBreak(
                        type=break_type,
                        label=break_label,
                        startTime=_minutes_to_hhmm(cursor + 15),
                        endTime=_minutes_to_hhmm(min(day_end, cursor + 75)),
                        durationMinutes=min(60, day_end - (cursor + 15)),
                    )
                )

            scheduled_days.append(
                ScheduledDay(
                    dayNumber=day_prop.day_number,
                    date=day_prop.date,
                    weekday=weekday_name,
                    theme=day_prop.theme,
                    summary=day_prop.summary,
                    startTime=_minutes_to_hhmm(day_start),
                    endTime=_minutes_to_hhmm(day_end),
                    isArrivalDay=is_arrival,
                    isDepartureDay=is_departure,
                    activities=activities,
                    breaks=breaks,
                    dailyDistanceKilometers=round(total_distance_km, 2) if has_distance else None,
                    warnings=day_warnings,
                )
            )
            global_warnings.extend(day_warnings)

        # Deduplicate warnings preserving order
        dedup_warnings = list(dict.fromkeys(global_warnings))
        return scheduled_days, dedup_warnings
