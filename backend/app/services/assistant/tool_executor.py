import asyncio
from datetime import datetime, timezone
from decimal import Decimal
import json
from typing import Any, Dict, List, Optional
from pydantic import ValidationError
from app.schemas.assistant import (
    AssistantPlaceRecommendation,
    AssistantProposalSummary,
    AssistantSource,
)
from app.schemas.budget import (
    AccommodationInput,
    BudgetEstimateRequest,
    ExpenseSplitRequest,
    SplitParticipantInput,
)
from app.schemas.itinerary import GeneratedItinerary
from app.schemas.maps import LocationPoint, RouteComputeRequest
from app.schemas.weather import PackingGenerateRequest
from app.services.assistant.action_proposals import ActionProposalManager
from app.services.assistant.assistant_tools import (
    ALLOWED_TOOL_NAMES,
    CalculateRouteArgs,
    CalculateSplitArgs,
    FindNearbyPlacesArgs,
    GetActiveItineraryArgs,
    GetActivityDetailsArgs,
    GetBudgetSummaryArgs,
    GetPackingArgs,
    GetPlaceDetailsArgs,
    GetWeatherArgs,
    ProposeItineraryRevisionArgs,
    SearchPlacesArgs,
)
from app.services.budget import (
    get_budget_calculator,
    get_budget_optimizer,
    get_expense_manager,
)
from app.services.discovery.discovery_service import DiscoveryService
from app.services.maps.routes_service import RoutesService
from app.services.packing import get_packing_service
from app.services.weather import get_weather_service

TOOL_EXECUTION_TIMEOUT_SECONDS = 15.0

TOOL_FRIENDLY_LABELS: Dict[str, str] = {
    "get_active_itinerary": "Checking your active itinerary",
    "search_places": "Searching verified destinations",
    "get_place_details": "Retrieving place details",
    "calculate_route": "Calculating travel route",
    "find_nearby_places": "Finding nearby attractions",
    "get_activity_details": "Inspecting scheduled activity",
    "propose_itinerary_revision": "Preparing itinerary proposal",
    "get_budget_summary": "Calculating trip budget",
    "compare_budget_options": "Analyzing budget optimization",
    "get_weather_forecast": "Checking destination weather",
    "get_weather_alerts": "Checking weather alerts",
    "get_packing_recommendations": "Generating packing checklist",
    "calculate_group_expense_split": "Calculating group expense split",
}


class AssistantToolExecutor:
    """Validates and executes allowlisted VEYRA application tools on behalf of the LLM."""

    def __init__(
        self,
        discovery_service: DiscoveryService,
        routes_service: RoutesService,
        proposal_manager: ActionProposalManager,
        active_itinerary: Optional[GeneratedItinerary],
        user_id: str,
        conversation_id: str,
        db_client: Any = None,
        max_tool_calls: int = 5,
    ):
        self.discovery_service = discovery_service
        self.routes_service = routes_service
        self.proposal_manager = proposal_manager
        self.active_itinerary = active_itinerary
        self.user_id = user_id
        self.conversation_id = conversation_id
        self.db_client = db_client
        self.max_tool_calls = max_tool_calls
        self.call_count = 0

        self.sources: List[AssistantSource] = []
        self.recommendations: List[AssistantPlaceRecommendation] = []
        self.latest_proposal: Optional[AssistantProposalSummary] = None
        self._seen_tool_calls: Dict[str, str] = {}

    async def execute(self, tool_name: str, raw_arguments: str) -> str:
        if tool_name not in ALLOWED_TOOL_NAMES:
            return json.dumps({"error": f"Tool '{tool_name}' is not permitted."})

        if self.call_count >= self.max_tool_calls:
            return json.dumps(
                {
                    "error": f"Tool call limit ({self.max_tool_calls}) reached for this turn. Summarize using the data already gathered."
                }
            )

        dedup_key = f"{tool_name}:{raw_arguments}"
        if dedup_key in self._seen_tool_calls:
            return self._seen_tool_calls[dedup_key]

        try:
            parsed_args = json.loads(raw_arguments) if raw_arguments else {}
        except ValueError:
            return json.dumps({"error": "Malformed JSON arguments provided for tool."})

        self.call_count += 1
        try:
            result_json = await asyncio.wait_for(
                self._dispatch(tool_name, parsed_args),
                timeout=TOOL_EXECUTION_TIMEOUT_SECONDS,
            )
        except asyncio.TimeoutError:
            result_json = json.dumps(
                {"error": f"Tool '{tool_name}' timed out after {TOOL_EXECUTION_TIMEOUT_SECONDS}s."}
            )
        except ValidationError as exc:
            result_json = json.dumps(
                {"error": f"Invalid arguments for '{tool_name}': {exc.error_count()} field error(s)."}
            )
        except Exception as exc:
            result_json = json.dumps({"error": f"Tool execution failed: {str(exc)}"})

        self._seen_tool_calls[dedup_key] = result_json
        return result_json

    async def _dispatch(self, tool_name: str, args: Dict[str, Any]) -> str:
        now_iso = datetime.now(timezone.utc).isoformat()

        if tool_name == "get_active_itinerary":
            GetActiveItineraryArgs.model_validate(args)
            if not self.active_itinerary:
                return json.dumps({"active": False, "message": "No active itinerary provided."})
            return json.dumps(
                {
                    "active": True,
                    "destination": self.active_itinerary.destinationName,
                    "dates": f"{self.active_itinerary.departureDate} to {self.active_itinerary.returnDate}",
                    "pace": self.active_itinerary.travelPace,
                    "days": [
                        {
                            "dayNumber": d.dayNumber,
                            "date": d.date,
                            "theme": d.theme,
                            "activities": [
                                {
                                    "placeId": a.placeId,
                                    "name": a.place.name,
                                    "start": a.startTime,
                                    "end": a.endTime,
                                }
                                for a in d.activities
                            ],
                        }
                        for d in self.active_itinerary.days
                    ],
                }
            )

        if tool_name == "search_places":
            valid = SearchPlacesArgs.model_validate(args)
            res = await self.discovery_service.search(
                category=valid.category,
                query=valid.query,
                destination_name=valid.destination,
                latitude=valid.latitude,
                longitude=valid.longitude,
                radius_meters=valid.radius_meters,
            )
            places_out = []
            for p in res.places[:6]:
                places_out.append(
                    {
                        "place_id": p.placeId,
                        "name": p.name,
                        "category": p.veyraCategory,
                        "address": p.formattedAddress,
                        "rating": p.rating,
                        "lat": p.latitude,
                        "lng": p.longitude,
                    }
                )
                self.recommendations.append(
                    AssistantPlaceRecommendation(
                        placeId=p.placeId,
                        name=p.name,
                        category=p.veyraCategory,
                        formattedAddress=p.formattedAddress,
                        rating=p.rating,
                    )
                )
                self.sources.append(
                    AssistantSource(
                        sourceType="place",
                        placeId=p.placeId,
                        title=p.name,
                        detail=p.formattedAddress,
                        retrievedAt=now_iso,
                    )
                )
            return json.dumps({"places": places_out})

        if tool_name == "get_place_details":
            valid = GetPlaceDetailsArgs.model_validate(args)
            p = await self.discovery_service.get_place_details(valid.place_id)
            self.sources.append(
                AssistantSource(
                    sourceType="place",
                    placeId=p.placeId,
                    title=p.name,
                    detail=p.formattedAddress,
                    retrievedAt=now_iso,
                )
            )
            return json.dumps(
                {
                    "place_id": p.placeId,
                    "name": p.name,
                    "address": p.formattedAddress,
                    "rating": p.rating,
                    "opening_hours": (
                        p.regularOpeningHours.weekdayDescriptions
                        if p.regularOpeningHours
                        else []
                    ),
                    "summary": p.editorialSummary,
                }
            )

        if tool_name == "calculate_route":
            valid = CalculateRouteArgs.model_validate(args)
            routes = await self.routes_service.compute_routes(
                RouteComputeRequest(
                    origin=LocationPoint(
                        latitude=valid.origin_lat, longitude=valid.origin_lng
                    ),
                    destination=LocationPoint(
                        latitude=valid.destination_lat, longitude=valid.destination_lng
                    ),
                    mode=valid.mode,
                    includeAlternatives=False,
                )
            )
            r = routes[0]
            self.sources.append(
                AssistantSource(
                    sourceType="route",
                    routeReference=r.routeId,
                    title=f"{valid.mode.capitalize()} Route Estimate",
                    detail=f"{r.durationFormatted or 'N/A'} · {r.distanceKilometers if r.distanceKilometers is not None else 'N/A'} km",
                    retrievedAt=now_iso,
                )
            )
            return json.dumps(
                {
                    "mode": valid.mode,
                    "distance_km": r.distanceKilometers,
                    "duration_formatted": r.durationFormatted,
                    "duration_seconds": r.durationSeconds,
                    "is_schedule_based": r.isScheduleBased,
                }
            )

        if tool_name == "find_nearby_places":
            valid = FindNearbyPlacesArgs.model_validate(args)
            ref_place = await self.discovery_service.get_place_details(
                valid.reference_place_id
            )
            if ref_place.latitude is None or ref_place.longitude is None:
                return json.dumps({"error": "Reference place has no verified coordinates."})
            res = await self.discovery_service.search(
                category=valid.category,
                destination_name=ref_place.name,
                latitude=ref_place.latitude,
                longitude=ref_place.longitude,
                radius_meters=valid.radius_meters,
            )
            nearby = []
            for p in res.places[:5]:
                if p.placeId == valid.reference_place_id:
                    continue
                nearby.append(
                    {
                        "place_id": p.placeId,
                        "name": p.name,
                        "category": p.veyraCategory,
                        "address": p.formattedAddress,
                        "rating": p.rating,
                        "lat": p.latitude,
                        "lng": p.longitude,
                    }
                )
                self.recommendations.append(
                    AssistantPlaceRecommendation(
                        placeId=p.placeId,
                        name=p.name,
                        category=p.veyraCategory,
                        formattedAddress=p.formattedAddress,
                        rating=p.rating,
                    )
                )
            return json.dumps({"nearby_places": nearby})

        if tool_name == "get_activity_details":
            valid = GetActivityDetailsArgs.model_validate(args)
            if not self.active_itinerary:
                return json.dumps({"error": "No active itinerary."})
            day = next(
                (d for d in self.active_itinerary.days if d.dayNumber == valid.day_number),
                None,
            )
            if not day:
                return json.dumps({"error": f"Day {valid.day_number} not found."})
            q = valid.activity_index_or_name.lower()
            matched = None
            if q.isdigit():
                idx = int(q) - 1
                if 0 <= idx < len(day.activities):
                    matched = day.activities[idx]
            if matched is None:
                matched = next(
                    (a for a in day.activities if q in a.place.name.lower()), None
                )
            if not matched:
                return json.dumps({"error": "Matching activity not found on that day."})
            return json.dumps(
                {
                    "place_id": matched.placeId,
                    "name": matched.place.name,
                    "start_time": matched.startTime,
                    "end_time": matched.endTime,
                    "lat": matched.place.latitude,
                    "lng": matched.place.longitude,
                    "hours_status": matched.openingHoursStatus,
                }
            )

        if tool_name == "propose_itinerary_revision":
            valid = ProposeItineraryRevisionArgs.model_validate(args)
            if not self.active_itinerary:
                return json.dumps(
                    {"error": "Cannot propose an itinerary revision without an active itinerary."}
                )

            replacement_name: Optional[str] = None
            if valid.replacement_place_id:
                try:
                    rep = await self.discovery_service.get_place_details(
                        valid.replacement_place_id
                    )
                    replacement_name = rep.name
                except Exception:
                    return json.dumps(
                        {"error": f"Replacement place_id '{valid.replacement_place_id}' could not be verified."}
                    )

            payload = self.proposal_manager.build_proposal_payload(
                revision_type=valid.revision_type,
                affected_day=valid.affected_day,
                remove_place_id=valid.remove_place_id,
                replace_place_id=valid.replace_place_id,
                replacement_place_id=valid.replacement_place_id,
                new_travel_pace=valid.new_travel_pace,
                instruction=valid.instruction,
                active_itinerary=self.active_itinerary,
                replacement_name=replacement_name,
            )
            proposal_summary = self.proposal_manager.persist_proposal(
                db_client=self.db_client,
                user_id=self.user_id,
                conversation_id=self.conversation_id,
                proposal_type=valid.revision_type,
                proposal_payload=payload,
                active_itinerary=self.active_itinerary,
            )
            self.latest_proposal = proposal_summary
            return json.dumps(
                {
                    "proposal_created": True,
                    "proposal_id": proposal_summary.proposalId,
                    "summary": proposal_summary.summary,
                }
            )

        if tool_name in ("get_budget_summary", "compare_budget_options"):
            valid = GetBudgetSummaryArgs.model_validate(args)
            req = BudgetEstimateRequest(
                currency=valid.currency,
                targetBudget=Decimal(str(valid.target_budget)) if valid.target_budget is not None else None,
                travellers=valid.travellers,
                durationDays=valid.duration_days,
                intercityFareTotal=Decimal(str(valid.intercity_fare_total)) if valid.intercity_fare_total is not None else None,
                accommodation=(
                    AccommodationInput(
                        nights=max(0, valid.duration_days - 1),
                        nightlyPrice=Decimal(str(valid.accommodation_nightly)),
                    )
                    if valid.accommodation_nightly is not None
                    else None
                ),
                dailyFoodPerPerson=Decimal(str(valid.daily_food_per_person)) if valid.daily_food_per_person is not None else None,
            )
            est = get_budget_calculator().calculate(req)
            if tool_name == "compare_budget_options":
                opt = get_budget_optimizer().optimize(est)
                return opt.model_dump_json()
            return est.model_dump_json()

        if tool_name in ("get_weather_forecast", "get_weather_alerts"):
            valid = GetWeatherArgs.model_validate(args)
            fc = await get_weather_service().get_forecast(
                latitude=valid.latitude,
                longitude=valid.longitude,
                itinerary=self.active_itinerary,
            )
            if tool_name == "get_weather_alerts":
                return json.dumps({"alerts": [a.model_dump() for a in fc.alerts]})
            return fc.model_dump_json()

        if tool_name == "get_packing_recommendations":
            valid = GetPackingArgs.model_validate(args)
            checklist = get_packing_service().generate(
                PackingGenerateRequest(
                    durationDays=valid.duration_days,
                    transportMode=valid.transport_mode,
                    interests=valid.interests,
                    itinerary=self.active_itinerary,
                )
            )
            return checklist.model_dump_json()

        if tool_name == "calculate_group_expense_split":
            valid = CalculateSplitArgs.model_validate(args)
            split = get_expense_manager().split_expense(
                ExpenseSplitRequest(
                    totalAmount=Decimal(str(valid.total_amount)),
                    currency=valid.currency,
                    splitMethod="equal",
                    participants=[SplitParticipantInput(name=n) for n in valid.participant_names],
                )
            )
            return split.model_dump_json()

        return json.dumps({"error": "Unhandled tool."})
