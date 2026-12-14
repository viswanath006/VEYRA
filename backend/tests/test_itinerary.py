from datetime import date, datetime, timezone
from types import SimpleNamespace
from unittest.mock import AsyncMock, MagicMock, patch
from fastapi.testclient import TestClient
from app.main import app
from app.schemas.discovery import DiscoverySearchResponse, OpeningHoursInfo, Place
from app.schemas.itinerary import TripBriefRequest
from app.schemas.maps import LocationPoint
from app.services.ai.ai_provider import (
    AIConfigurationError,
    AIOutputValidationError,
    AIRateLimitError,
    AIRefusalError,
    AITimeoutError,
)
from app.services.ai.output_parser import parse_and_validate_proposal
from app.services.itinerary.itinerary_scheduler import (
    ItineraryScheduler,
    check_opening_hours_for_date,
)
from app.services.maps.route_matrix_service import MAX_MATRIX_ELEMENTS, RouteMatrixService

client = TestClient(app)


def _place(pid: str, name: str, closed_monday: bool = False, with_hours: bool = True) -> Place:
    hours = None
    if with_hours:
        hours = OpeningHoursInfo(
            weekdayDescriptions=[
                "Monday: Closed" if closed_monday else "Monday: 9:00 AM – 6:00 PM",
                "Tuesday: 9:00 AM – 6:00 PM",
                "Wednesday: 9:00 AM – 6:00 PM",
                "Thursday: 9:00 AM – 6:00 PM",
                "Friday: 9:00 AM – 6:00 PM",
                "Saturday: 9:00 AM – 6:00 PM",
                "Sunday: 9:00 AM – 6:00 PM",
            ]
        )
    return Place(
        placeId=pid,
        name=name,
        formattedAddress=f"{name}, Hyderabad",
        latitude=17.3616,
        longitude=78.4747,
        veyraCategory="Historical",
        rating=4.5,
        regularOpeningHours=hours,
        dataRetrievedAt=datetime.now(timezone.utc).isoformat(),
    )


def _sample_brief(days: int = 3, pace: str = "balanced") -> TripBriefRequest:
    dep = date(2026, 12, 14)  # Monday
    ret = date(2026, 12, 14 + days - 1)
    return TripBriefRequest(
        origin=LocationPoint(name="Mumbai", latitude=19.076, longitude=72.8777),
        destination=LocationPoint(name="Hyderabad", latitude=17.385, longitude=78.4867),
        departureDate=dep,
        returnDate=ret,
        travellers=2,
        intercityTransport="train",
        localTransport="mixed",
        budgetPreference="Moderate",
        interests=["Historical", "Food", "Nature"],
        travelPace=pace,  # type: ignore[arg-type]
    )


def _valid_ai_payload(days: int = 3):
    day_list = []
    for i in range(days):
        day_list.append(
            {
                "day_number": i + 1,
                "date": f"2026-12-{14 + i}",
                "theme": f"Day {i + 1} Theme",
                "summary": "Curated exploration of top spots.",
                "activities": [
                    {
                        "place_id": f"p_{i}_1",
                        "preferred_time_window": "morning",
                        "estimated_visit_duration_minutes": 90,
                        "reason_for_selection": "Matches historical interest.",
                        "priority": "must_see",
                    },
                    {
                        "place_id": f"p_{i}_2",
                        "preferred_time_window": "afternoon",
                        "estimated_visit_duration_minutes": 90,
                        "reason_for_selection": "Matches food/nature interest.",
                        "priority": "recommended",
                    },
                ],
                "breaks": [{"type": "lunch", "preferred_time_window": "13:00"}],
            }
        )
    return {
        "trip_summary": {
            "destination": "Hyderabad",
            "duration_days": days,
            "travel_style": "Balanced",
            "summary": "A balanced cultural and culinary trip.",
        },
        "days": day_list,
        "recommendations": ["Wear comfortable walking shoes."],
        "warnings": [],
    }


def test_ai_output_parser_valid_and_invalid_cases():
    allowed = {"p_0_1", "p_0_2", "p_1_1", "p_1_2", "p_2_1", "p_2_2"}
    proposal = parse_and_validate_proposal(_valid_ai_payload(3), allowed, expected_days=3)
    assert len(proposal.days) == 3

    # Unknown place_id rejected
    bad_unknown = _valid_ai_payload(1)
    bad_unknown["days"][0]["activities"][0]["place_id"] = "invented_id"
    try:
        parse_and_validate_proposal(bad_unknown, allowed, expected_days=1)
        assert False, "Expected AIOutputValidationError for unknown place_id"
    except AIOutputValidationError:
        pass

    # Duplicate place_id rejected
    bad_dup = _valid_ai_payload(1)
    bad_dup["days"][0]["activities"][1]["place_id"] = "p_0_1"
    try:
        parse_and_validate_proposal(bad_dup, allowed, expected_days=1)
        assert False, "Expected AIOutputValidationError for duplicate place_id"
    except AIOutputValidationError:
        pass


def test_opening_hours_validation_closed_and_missing():
    closed_place = _place("p1", "Closed Museum", closed_monday=True)
    status_closed, _ = check_opening_hours_for_date(closed_place, "2026-12-14", 600, 690)
    assert status_closed == "conflict_warning"

    no_hours_place = _place("p2", "Unlisted Park", with_hours=False)
    status_missing, note = check_opening_hours_for_date(no_hours_place, "2026-12-14", 600, 690)
    assert status_missing == "unverified"
    assert "unavailable" in (note or "").lower()


def test_route_matrix_limit_and_scheduling():
    matrix_svc = RouteMatrixService()
    pts = [LocationPoint(latitude=17.0 + i * 0.01, longitude=78.0) for i in range(11)]
    import asyncio

    try:
        asyncio.run(matrix_svc.compute_matrix(pts, pts))
        assert False, "Expected ValueError when exceeding MAX_MATRIX_ELEMENTS"
    except ValueError:
        assert MAX_MATRIX_ELEMENTS == 100


def test_scheduler_and_validator_3_day_and_arrival_buffer():
    import asyncio

    brief = _sample_brief(3, pace="balanced")
    brief.intercityDepartureTime = "2026-12-14T08:00:00Z"
    brief.intercityDurationSeconds = 7200  # Arrives 10:00 + 60m buffer = 11:00 start

    allowed = {"p_0_1", "p_0_2", "p_1_1", "p_1_2", "p_2_1", "p_2_2"}
    place_lookup = {pid: _place(pid, f"Place {pid}") for pid in allowed}
    proposal = parse_and_validate_proposal(_valid_ai_payload(3), allowed, expected_days=3)

    scheduler = ItineraryScheduler()
    days, warnings = asyncio.run(scheduler.schedule_proposal(proposal, place_lookup, brief))
    assert len(days) == 3
    assert days[0].isArrivalDay is True
    assert days[0].startTime == "11:00"
    assert days[2].isDepartureDay is True


def test_itinerary_endpoints_require_auth():
    brief_json = _sample_brief(1).model_dump(mode="json")
    assert client.post("/api/v1/itineraries/generate", json=brief_json).status_code == 401


def test_itinerary_generate_and_error_states():
    mock_user = SimpleNamespace(
        id="11111111-1111-1111-1111-111111111111",
        email="elena@veyra.travel",
        user_metadata={"full_name": "Elena"},
        email_confirmed_at="2026-12-14T08:00:00Z",
    )
    mock_auth_client = MagicMock()
    mock_auth_client.auth.get_user.return_value = SimpleNamespace(user=mock_user)

    places_list = [_place(f"p_0_{i}", f"Spot {i}") for i in range(1, 5)]
    mock_discovery_resp = DiscoverySearchResponse(places=places_list)

    with patch("app.core.security.get_supabase_client", return_value=mock_auth_client), patch(
        "app.core.security.get_settings"
    ) as mock_sec_settings, patch(
        "app.services.discovery.discovery_service.DiscoveryService.search",
        new=AsyncMock(return_value=mock_discovery_resp),
    ), patch(
        "app.services.ai.openai_provider.OpenAIProvider.generate_structured_itinerary",
        new=AsyncMock(return_value=_valid_ai_payload(1)),
    ):
        mock_sec_settings.return_value.is_supabase_configured = True
        headers = {"Authorization": "Bearer valid-jwt"}
        resp = client.post(
            "/api/v1/itineraries/generate",
            json=_sample_brief(1).model_dump(mode="json"),
            headers=headers,
        )
        assert resp.status_code == 200
        body = resp.json()["data"]
        assert body["durationDays"] == 1
        assert body["validation"]["isFeasible"] is True
        assert len(body["days"][0]["activities"]) == 2

        # AI error states: timeout, rate limit, refusal, missing key
        for exc, code in [
            (AIConfigurationError(), 503),
            (AITimeoutError(), 504),
            (AIRateLimitError(), 429),
            (AIRefusalError(), 422),
        ]:
            with patch(
                "app.services.ai.openai_provider.OpenAIProvider.generate_structured_itinerary",
                new=AsyncMock(side_effect=exc),
            ):
                err_resp = client.post(
                    "/api/v1/itineraries/generate",
                    json=_sample_brief(1).model_dump(mode="json"),
                    headers=headers,
                )
                assert err_resp.status_code == code
