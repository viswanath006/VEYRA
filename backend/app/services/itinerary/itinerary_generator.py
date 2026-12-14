from datetime import datetime, timezone
from typing import Dict
import uuid
from app.schemas.discovery import Place
from app.schemas.itinerary import GeneratedItinerary, TripBriefRequest
from app.services.ai.ai_provider import AIProvider
from app.services.ai.itinerary_schema import ITINERARY_PROPOSAL_JSON_SCHEMA
from app.services.ai.output_parser import parse_and_validate_proposal
from app.services.ai.prompt_builder import build_itinerary_prompts
from app.services.discovery.discovery_service import DiscoveryService
from app.services.itinerary.attraction_selector import AttractionSelector
from app.services.itinerary.itinerary_scheduler import ItineraryScheduler
from app.services.itinerary.itinerary_validator import ItineraryValidator
from app.services.itinerary.trip_context_builder import TripContextBuilder
from app.services.maps.base_provider import MapsValidationError


class ItineraryGenerator:
    """Orchestrates end-to-end AI + deterministic itinerary generation."""

    def __init__(
        self,
        discovery_service: DiscoveryService,
        ai_provider: AIProvider,
        scheduler: ItineraryScheduler | None = None,
        validator: ItineraryValidator | None = None,
    ):
        self.discovery_service = discovery_service
        self.ai_provider = ai_provider
        self.context_builder = TripContextBuilder(discovery_service)
        self.selector = AttractionSelector()
        self.scheduler = scheduler or ItineraryScheduler()
        self.validator = validator or ItineraryValidator()

    async def generate(
        self,
        trip_brief: TripBriefRequest,
        revision_instruction: str | None = None,
    ) -> GeneratedItinerary:
        day_dates = self.context_builder.compute_day_dates(trip_brief)
        duration_days = len(day_dates)

        raw_candidates = await self.context_builder.gather_candidate_places(trip_brief)
        candidates = self.selector.select_candidates(
            raw_candidates, trip_brief, duration_days
        )

        if not candidates:
            raise MapsValidationError(
                "No verified attractions were found for this destination and interest combination. "
                "Try broadening your travel interests or selecting a major nearby city."
            )

        place_lookup: Dict[str, Place] = {p.placeId: p for p in candidates}

        arrival_note = (
            f"Intercity mode: {trip_brief.intercityTransport}. "
            + (
                f"Departure {trip_brief.intercityDepartureTime}, travel duration ~{round(trip_brief.intercityDurationSeconds / 60)} min + 60 min buffer."
                if trip_brief.intercityDepartureTime and trip_brief.intercityDurationSeconds
                else "Schedule Day 1 calmly after arrival."
            )
        )
        departure_note = (
            "Reserve at least 2 hours at the end of the final day for departure transit."
            if duration_days > 1
            else "Single-day trip: keep schedule compact within sightseeing window."
        )

        prompts = build_itinerary_prompts(
            trip_brief=trip_brief,
            candidate_places=candidates,
            duration_days=duration_days,
            day_dates=day_dates,
            arrival_note=arrival_note,
            departure_note=departure_note,
            revision_instruction=revision_instruction,
        )

        raw_ai_json = await self.ai_provider.generate_structured_itinerary(
            system_prompt=prompts["system_prompt"],
            user_prompt=prompts["user_prompt"],
            json_schema=ITINERARY_PROPOSAL_JSON_SCHEMA,
        )

        proposal = parse_and_validate_proposal(
            raw_payload=raw_ai_json,
            allowed_place_ids=set(place_lookup.keys()),
            expected_days=duration_days,
        )

        scheduled_days, warnings = await self.scheduler.schedule_proposal(
            proposal=proposal,
            place_lookup=place_lookup,
            trip_brief=trip_brief,
        )

        if len(candidates) < duration_days * 2:
            warnings.append(
                f"Limited verified attractions ({len(candidates)}) were available for {duration_days} day(s); "
                "consider broadening interests or exploring nearby towns on Explore."
            )

        itinerary = GeneratedItinerary(
            itineraryId=str(uuid.uuid4()),
            requestId=str(uuid.uuid4()),
            destinationName=trip_brief.destination.name
            or trip_brief.destination.formattedAddress
            or proposal.trip_summary.destination,
            originName=trip_brief.origin.name
            or trip_brief.origin.formattedAddress
            or "Origin",
            departureDate=trip_brief.departureDate.isoformat(),
            returnDate=trip_brief.returnDate.isoformat(),
            durationDays=duration_days,
            travellers=trip_brief.travellers,
            intercityTransport=trip_brief.intercityTransport,
            localTransport=trip_brief.localTransport,
            budgetPreference=trip_brief.budgetPreference,
            travelPace=trip_brief.travelPace,
            overviewSummary=proposal.trip_summary.summary,
            days=scheduled_days,
            recommendations=proposal.recommendations,
            warnings=list(dict.fromkeys(warnings)),
            validation={
                "isFeasible": True,
                "qualityScore": 100,
                "errors": [],
                "warnings": [],
                "correctionsApplied": [],
            },
            provider=self.ai_provider.provider_name,
            generatedAt=datetime.now(timezone.utc).isoformat(),
            isConfirmedBooking=False,
        )

        itinerary.validation = self.validator.validate(itinerary, trip_brief)
        return itinerary
