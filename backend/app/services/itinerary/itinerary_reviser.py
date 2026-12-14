from app.schemas.itinerary import (
    GeneratedItinerary,
    ItineraryReviseRequest,
    ScheduledDay,
)
from app.services.ai.itinerary_schema import (
    AIItineraryProposal,
    AIProposedActivity,
    AIProposedDay,
    AITripSummary,
)
from app.services.itinerary.itinerary_generator import ItineraryGenerator
from app.services.maps.base_provider import MapsValidationError


class ItineraryReviser:
    """Handles full, single-day, or activity-level itinerary revisions."""

    def __init__(self, generator: ItineraryGenerator):
        self.generator = generator

    async def revise(self, request: ItineraryReviseRequest) -> GeneratedItinerary:
        itinerary = request.existingItinerary.model_copy(deep=True)
        brief = request.tripBrief

        if request.scope in ("full", "preferences"):
            return await self.generator.generate(
                trip_brief=brief,
                revision_instruction=request.instruction,
            )

        if request.scope == "activity_remove":
            if not request.targetDayNumber or not request.removePlaceId:
                raise MapsValidationError(
                    "targetDayNumber and removePlaceId are required for activity removal."
                )
            updated_days = []
            for day in itinerary.days:
                if day.dayNumber == request.targetDayNumber:
                    remaining = [
                        act for act in day.activities if act.placeId != request.removePlaceId
                    ]
                    rebuilt = await self._reschedule_single_day(day, remaining, brief)
                    updated_days.append(rebuilt)
                else:
                    updated_days.append(day)

            itinerary.days = updated_days
            itinerary.validation = self.generator.validator.validate(itinerary, brief)
            return itinerary

        if request.scope == "activity_replace":
            if (
                not request.targetDayNumber
                or not request.replacePlaceId
                or not request.replacementPlaceId
            ):
                raise MapsValidationError(
                    "targetDayNumber, replacePlaceId, and replacementPlaceId are required."
                )

            new_place = await self.generator.discovery_service.get_place_details(
                request.replacementPlaceId
            )

            updated_days = []
            for day in itinerary.days:
                if day.dayNumber == request.targetDayNumber:
                    rebuilt = await self._replace_and_reschedule_day(
                        day=day,
                        old_place_id=request.replacePlaceId,
                        new_place=new_place,
                        trip_brief=brief,
                    )
                    updated_days.append(rebuilt)
                else:
                    updated_days.append(day)

            itinerary.days = updated_days
            itinerary.validation = self.generator.validator.validate(itinerary, brief)
            return itinerary

        # Single-day regeneration: preserve all other days untouched
        if request.scope == "day":
            if not request.targetDayNumber:
                raise MapsValidationError("targetDayNumber is required for single-day regeneration.")

            used_elsewhere = [
                act.placeId
                for d in itinerary.days
                if d.dayNumber != request.targetDayNumber
                for act in d.activities
            ]
            brief_copy = brief.model_copy(deep=True)
            brief_copy.excludePlaceIds = list(
                set(brief_copy.excludePlaceIds + used_elsewhere)
            )
            regenerated = await self.generator.generate(
                trip_brief=brief_copy,
                revision_instruction=request.instruction
                or f"Focus on regenerating Day {request.targetDayNumber}.",
            )
            target_new = next(
                (d for d in regenerated.days if d.dayNumber == request.targetDayNumber),
                None,
            )
            if target_new:
                itinerary.days = [
                    target_new if d.dayNumber == request.targetDayNumber else d
                    for d in itinerary.days
                ]
            itinerary.validation = self.generator.validator.validate(itinerary, brief)
            return itinerary

        return itinerary

    async def _reschedule_single_day(self, day: ScheduledDay, activities, trip_brief) -> ScheduledDay:
        place_lookup = {a.placeId: a.place for a in activities}
        proposal = AIItineraryProposal(
            trip_summary=AITripSummary(
                destination=trip_brief.destination.name or "Destination",
                duration_days=1,
                travel_style=trip_brief.travelPace,
                summary=day.summary,
            ),
            days=[
                AIProposedDay(
                    day_number=day.dayNumber,
                    date=day.date,
                    theme=day.theme,
                    summary=day.summary,
                    activities=[
                        AIProposedActivity(
                            place_id=a.placeId,
                            preferred_time_window="morning",
                            estimated_visit_duration_minutes=a.estimatedVisitDurationMinutes,
                            reason_for_selection=a.reasonForSelection,
                            priority=a.priority,
                        )
                        for a in activities
                    ],
                    breaks=[],
                )
            ],
            recommendations=[],
            warnings=[],
        )
        days, _ = await self.generator.scheduler.schedule_proposal(
            proposal=proposal,
            place_lookup=place_lookup,
            trip_brief=trip_brief,
        )
        return days[0] if days else day

    async def _replace_and_reschedule_day(
        self, day: ScheduledDay, old_place_id: str, new_place, trip_brief
    ) -> ScheduledDay:
        place_lookup = {a.placeId: a.place for a in day.activities if a.placeId != old_place_id}
        place_lookup[new_place.placeId] = new_place

        new_prop_activities = []
        for a in day.activities:
            if a.placeId == old_place_id:
                new_prop_activities.append(
                    AIProposedActivity(
                        place_id=new_place.placeId,
                        preferred_time_window="morning",
                        estimated_visit_duration_minutes=a.estimatedVisitDurationMinutes,
                        reason_for_selection="Selected by user as replacement attraction.",
                        priority=a.priority,
                    )
                )
            else:
                new_prop_activities.append(
                    AIProposedActivity(
                        place_id=a.placeId,
                        preferred_time_window="morning",
                        estimated_visit_duration_minutes=a.estimatedVisitDurationMinutes,
                        reason_for_selection=a.reasonForSelection,
                        priority=a.priority,
                    )
                )

        proposal = AIItineraryProposal(
            trip_summary=AITripSummary(
                destination=trip_brief.destination.name or "Destination",
                duration_days=1,
                travel_style=trip_brief.travelPace,
                summary=day.summary,
            ),
            days=[
                AIProposedDay(
                    day_number=day.dayNumber,
                    date=day.date,
                    theme=day.theme,
                    summary=day.summary,
                    activities=new_prop_activities,
                    breaks=[],
                )
            ],
            recommendations=[],
            warnings=[],
        )
        days, _ = await self.generator.scheduler.schedule_proposal(
            proposal=proposal,
            place_lookup=place_lookup,
            trip_brief=trip_brief,
        )
        return days[0] if days else day
