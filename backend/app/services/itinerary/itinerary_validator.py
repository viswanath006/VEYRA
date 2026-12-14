from typing import List, Set
from app.schemas.itinerary import (
    GeneratedItinerary,
    ItineraryValidationReport,
    TripBriefRequest,
)
from app.services.itinerary.attraction_selector import get_daily_capacity
from app.services.itinerary.itinerary_scheduler import _hhmm_to_minutes


class ItineraryValidator:
    """Independent validation engine verifying itinerary feasibility and constraints."""

    def validate(
        self,
        itinerary: GeneratedItinerary,
        trip_brief: TripBriefRequest,
    ) -> ItineraryValidationReport:
        errors: List[str] = []
        warnings: List[str] = list(itinerary.warnings)
        corrections: List[str] = []

        expected_days = (trip_brief.returnDate - trip_brief.departureDate).days + 1
        if len(itinerary.days) != expected_days:
            errors.append(
                f"Day count mismatch: expected {expected_days} day(s), got {len(itinerary.days)}."
            )

        excluded = set(trip_brief.excludePlaceIds)
        seen_places: Set[str] = set()
        daily_cap = get_daily_capacity(trip_brief.travelPace)

        for day in itinerary.days:
            if len(day.activities) > daily_cap:
                warnings.append(
                    f"Day {day.dayNumber} has {len(day.activities)} activities, exceeding {trip_brief.travelPace} pace ({daily_cap})."
                )

            day_start_min = _hhmm_to_minutes(day.startTime)
            day_end_min = _hhmm_to_minutes(day.endTime)
            prev_end = day_start_min

            for act in day.activities:
                if act.placeId in excluded:
                    errors.append(
                        f"Excluded place '{act.place.name}' ({act.placeId}) appears on Day {day.dayNumber}."
                    )

                if act.placeId in seen_places:
                    errors.append(
                        f"Duplicate attraction '{act.place.name}' scheduled more than once."
                    )
                seen_places.add(act.placeId)

                start_min = _hhmm_to_minutes(act.startTime)
                end_min = _hhmm_to_minutes(act.endTime)

                if end_min <= start_min:
                    errors.append(
                        f"Invalid time slot for '{act.place.name}' on Day {day.dayNumber}."
                    )
                if start_min < prev_end:
                    errors.append(
                        f"Overlapping time slot for '{act.place.name}' on Day {day.dayNumber}."
                    )
                if start_min < day_start_min or end_min > day_end_min:
                    errors.append(
                        f"'{act.place.name}' on Day {day.dayNumber} falls outside sightseeing boundaries ({day.startTime}–{day.endTime})."
                    )

                if act.openingHoursStatus == "conflict_warning":
                    warnings.append(
                        act.openingHoursNote
                        or f"Opening-hours conflict for '{act.place.name}' on Day {day.dayNumber}."
                    )

                prev_end = end_min

        # Check quality score
        score = 100
        score -= len(errors) * 25
        score -= min(40, len(warnings) * 5)
        score = max(0, min(100, score))

        return ItineraryValidationReport(
            isFeasible=len(errors) == 0,
            qualityScore=score,
            errors=errors,
            warnings=list(dict.fromkeys(warnings)),
            correctionsApplied=corrections,
        )
