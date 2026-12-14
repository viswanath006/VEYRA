import hashlib
import json
from typing import Any, Dict, List, Optional
from app.schemas.assistant import AssistantMessageRecord
from app.schemas.itinerary import GeneratedItinerary, TripBriefRequest


def compute_itinerary_version_hash(itinerary: Optional[GeneratedItinerary]) -> str:
    """Compute a deterministic SHA-256 hash of the active itinerary's schedule structure."""
    if itinerary is None:
        return "no-active-itinerary"

    canonical = {
        "itineraryId": itinerary.itineraryId,
        "departureDate": itinerary.departureDate,
        "returnDate": itinerary.returnDate,
        "travelPace": itinerary.travelPace,
        "days": [
            {
                "dayNumber": d.dayNumber,
                "date": d.date,
                "activities": [
                    {
                        "placeId": a.placeId,
                        "startTime": a.startTime,
                        "endTime": a.endTime,
                    }
                    for a in d.activities
                ],
            }
            for d in itinerary.days
        ],
    }
    encoded = json.dumps(canonical, sort_keys=True).encode("utf-8")
    return hashlib.sha256(encoded).hexdigest()[:16]


def build_bounded_context_summary(
    itinerary: Optional[GeneratedItinerary],
    trip_brief: Optional[TripBriefRequest],
) -> str:
    """Create a concise, bounded summary of the active trip and itinerary for the LLM."""
    if itinerary is None:
        return "ACTIVE ITINERARY: None. Provide general VEYRA travel assistance using verified discovery and routing tools."

    summary_obj: Dict[str, Any] = {
        "destination": itinerary.destinationName,
        "origin": itinerary.originName,
        "dates": f"{itinerary.departureDate} to {itinerary.returnDate}",
        "duration_days": itinerary.durationDays,
        "travellers": itinerary.travellers,
        "intercity_transport": itinerary.intercityTransport,
        "local_transport": itinerary.localTransport,
        "budget_preference": itinerary.budgetPreference,
        "travel_pace": itinerary.travelPace,
        "interests": trip_brief.interests if trip_brief else [],
        "days": [
            {
                "day_number": d.dayNumber,
                "date": d.date,
                "weekday": d.weekday,
                "theme": d.theme,
                "activities": [
                    {
                        "place_id": a.placeId,
                        "name": a.place.name,
                        "category": a.place.veyraCategory,
                        "start": a.startTime,
                        "end": a.endTime,
                        "lat": a.place.latitude,
                        "lng": a.place.longitude,
                        "hours_status": a.openingHoursStatus,
                    }
                    for a in d.activities
                ],
                "warnings": d.warnings,
            }
            for d in itinerary.days
        ],
    }
    return f"<ACTIVE_ITINERARY_CONTEXT>\n{json.dumps(summary_obj, indent=2)}\n</ACTIVE_ITINERARY_CONTEXT>"


def build_bounded_history_messages(
    history: List[AssistantMessageRecord],
    max_messages: int,
) -> List[Dict[str, str]]:
    """Return chronological bounded history suitable for Responses API input."""
    recent = [
        m for m in history if m.message_status == "completed"
    ][-max_messages:]
    return [{"role": m.role, "content": m.content} for m in recent]
