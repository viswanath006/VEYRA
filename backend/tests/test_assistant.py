import asyncio
from datetime import date, datetime, timedelta, timezone
import json
from types import SimpleNamespace
from unittest.mock import AsyncMock, MagicMock, patch
from fastapi import HTTPException
from fastapi.testclient import TestClient
from app.main import app
from app.schemas.discovery import DiscoverySearchResponse, Place
from app.schemas.itinerary import GeneratedItinerary, TripBriefRequest
from app.schemas.maps import LocationPoint, NormalizedRoute
from app.services.assistant.action_proposals import ActionProposalManager
from app.services.assistant.assistant_context import compute_itinerary_version_hash
from app.services.assistant.tool_executor import AssistantToolExecutor

client = TestClient(app)


def _mock_place(pid="p1", name="Charminar"):
    return Place(
        placeId=pid,
        name=name,
        formattedAddress="Hyderabad, Telangana",
        latitude=17.3616,
        longitude=78.4747,
        veyraCategory="Historical",
        rating=4.6,
        dataRetrievedAt=datetime.now(timezone.utc).isoformat(),
    )


def _mock_itinerary():
    return GeneratedItinerary(
        itineraryId="itin-1",
        requestId="req-1",
        destinationName="Hyderabad",
        originName="Mumbai",
        departureDate="2026-12-14",
        returnDate="2026-12-14",
        durationDays=1,
        travellers=2,
        intercityTransport="train",
        localTransport="mixed",
        budgetPreference="Moderate",
        travelPace="balanced",
        overviewSummary="A balanced day in Hyderabad.",
        days=[],
        recommendations=[],
        warnings=[],
        validation={
            "isFeasible": True,
            "qualityScore": 100,
            "errors": [],
            "warnings": [],
            "correctionsApplied": [],
        },
        generatedAt=datetime.now(timezone.utc).isoformat(),
    )


def _mock_brief():
    return TripBriefRequest(
        origin=LocationPoint(name="Mumbai", latitude=19.076, longitude=72.8777),
        destination=LocationPoint(name="Hyderabad", latitude=17.385, longitude=78.4867),
        departureDate=date(2026, 12, 14),
        returnDate=date(2026, 12, 14),
        travellers=2,
    )


def test_assistant_endpoints_require_auth():
    assert client.get("/api/v1/assistant/conversations").status_code == 401
    assert client.post("/api/v1/assistant/conversations", json={"title": "Test"}).status_code == 401
    assert client.post("/api/v1/assistant/proposals/prop-1/discard").status_code == 401


def test_tool_executor_validation_limits_and_execution():
    discovery = MagicMock()
    discovery.search = AsyncMock(
        return_value=DiscoverySearchResponse(places=[_mock_place("p1", "Charminar")])
    )
    discovery.get_place_details = AsyncMock(return_value=_mock_place("p1", "Charminar"))

    routes = MagicMock()
    routes.compute_routes = AsyncMock(
        return_value=[
            NormalizedRoute(
                routeId="r1",
                travelMode="DRIVE",
                requestedMode="car",
                distanceKilometers=12.4,
                durationSeconds=1500,
                durationFormatted="25m",
                computedAt=datetime.now(timezone.utc).isoformat(),
            )
        ]
    )

    executor = AssistantToolExecutor(
        discovery_service=discovery,
        routes_service=routes,
        proposal_manager=ActionProposalManager(),
        active_itinerary=_mock_itinerary(),
        user_id="user-1",
        conversation_id="conv-1",
        max_tool_calls=3,
    )

    # 1. Unknown tool rejected
    unknown_res = json.loads(asyncio.run(executor.execute("run_shell", "{}")))
    assert "not permitted" in unknown_res["error"]

    # 2. Malformed JSON rejected
    bad_json = json.loads(asyncio.run(executor.execute("search_places", "{bad")))
    assert "Malformed JSON" in bad_json["error"]

    # 3. Valid search_places execution
    search_res = json.loads(
        asyncio.run(
            executor.execute(
                "search_places",
                json.dumps(
                    {
                        "destination": "Hyderabad",
                        "query": None,
                        "category": "historical",
                        "radius_meters": 15000,
                    }
                ),
            )
        )
    )
    assert search_res["places"][0]["place_id"] == "p1"

    # 4. Valid get_place_details execution
    details_res = json.loads(
        asyncio.run(executor.execute("get_place_details", json.dumps({"place_id": "p1"})))
    )
    assert details_res["name"] == "Charminar"

    # 5. Valid calculate_route execution
    route_res = json.loads(
        asyncio.run(
            executor.execute(
                "calculate_route",
                json.dumps(
                    {
                        "origin_lat": 17.36,
                        "origin_lng": 78.47,
                        "destination_lat": 17.41,
                        "destination_lng": 78.48,
                        "mode": "car",
                    }
                ),
            )
        )
    )
    assert route_res["distance_km"] == 12.4

    # 6. Tool call limit enforced on 4th call
    limit_res = json.loads(
        asyncio.run(
            executor.execute("get_active_itinerary", json.dumps({"include_warnings": True}))
        )
    )
    assert "limit" in limit_res["error"].lower()


def test_proposal_lifecycle_expiry_stale_and_apply():
    itin = _mock_itinerary()
    brief = _mock_brief()
    valid_hash = compute_itinerary_version_hash(itin)

    reviser = MagicMock()
    reviser.revise = AsyncMock(return_value=itin)
    manager = ActionProposalManager(reviser=reviser)

    # 1. Expired proposal -> 410
    expired_db = MagicMock()
    expired_db.table.return_value.select.return_value.eq.return_value.eq.return_value.maybe_single.return_value.execute.return_value = SimpleNamespace(
        data={
            "id": "prop-exp",
            "user_id": "u1",
            "proposal_type": "day",
            "proposal_payload": {"scope": "day", "targetDayNumber": 1, "instruction": "Relax"},
            "itinerary_version_hash": valid_hash,
            "status": "pending",
            "expires_at": (datetime.now(timezone.utc) - timedelta(minutes=5)).isoformat(),
        }
    )
    try:
        asyncio.run(manager.apply_proposal(expired_db, "u1", "prop-exp", itin, brief))
        assert False, "Expected 410 for expired proposal"
    except HTTPException as exc:
        assert exc.status_code == 410

    # 2. Stale itinerary hash -> 409
    stale_db = MagicMock()
    stale_db.table.return_value.select.return_value.eq.return_value.eq.return_value.maybe_single.return_value.execute.return_value = SimpleNamespace(
        data={
            "id": "prop-stale",
            "user_id": "u1",
            "proposal_type": "day",
            "proposal_payload": {"scope": "day", "targetDayNumber": 1, "instruction": "Relax"},
            "itinerary_version_hash": "different-hash",
            "status": "pending",
            "expires_at": (datetime.now(timezone.utc) + timedelta(minutes=20)).isoformat(),
        }
    )
    try:
        asyncio.run(manager.apply_proposal(stale_db, "u1", "prop-stale", itin, brief))
        assert False, "Expected 409 for stale proposal"
    except HTTPException as exc:
        assert exc.status_code == 409

    # 3. Valid apply -> succeeds & marks applied
    ok_db = MagicMock()
    ok_db.table.return_value.select.return_value.eq.return_value.eq.return_value.maybe_single.return_value.execute.return_value = SimpleNamespace(
        data={
            "id": "prop-ok",
            "user_id": "u1",
            "proposal_type": "day",
            "proposal_payload": {"scope": "day", "targetDayNumber": 1, "instruction": "Relax"},
            "itinerary_version_hash": valid_hash,
            "status": "pending",
            "expires_at": (datetime.now(timezone.utc) + timedelta(minutes=20)).isoformat(),
        }
    )
    res = asyncio.run(manager.apply_proposal(ok_db, "u1", "prop-ok", itin, brief))
    assert res.proposal.status == "applied"


def test_stream_endpoint_and_message_length():
    mock_user = SimpleNamespace(
        id="11111111-1111-1111-1111-111111111111",
        email="elena@veyra.travel",
        user_metadata={"full_name": "Elena"},
        email_confirmed_at="2026-12-14T08:00:00Z",
    )
    mock_auth_client = MagicMock()
    mock_auth_client.auth.get_user.return_value = SimpleNamespace(user=mock_user)

    mock_db = MagicMock()
    # get_conversation ownership check
    mock_db.table.return_value.select.return_value.eq.return_value.eq.return_value.maybe_single.return_value.execute.return_value = SimpleNamespace(
        data={
            "id": "conv-1",
            "user_id": "11111111-1111-1111-1111-111111111111",
            "title": "Hyderabad",
            "created_at": "2026-12-14T08:00:00Z",
            "updated_at": "2026-12-14T08:00:00Z",
        }
    )
    mock_db.table.return_value.select.return_value.eq.return_value.order.return_value.limit.return_value.execute.return_value = SimpleNamespace(
        data=[]
    )
    mock_db.table.return_value.insert.return_value.execute.return_value = SimpleNamespace(
        data=[
            {
                "id": "msg-1",
                "conversation_id": "conv-1",
                "role": "assistant",
                "content": "Hello from VEYRA AI!",
                "message_status": "completed",
                "metadata": {},
                "created_at": "2026-12-14T08:01:00Z",
            }
        ]
    )

    async def fake_stream(*args, **kwargs):
        yield {"type": "assistant_text_delta", "delta": "Hello from "}
        yield {"type": "assistant_text_delta", "delta": "VEYRA AI!"}

    with patch("app.core.security.get_supabase_client", return_value=mock_auth_client), patch(
        "app.core.security.get_settings"
    ) as mock_sec_settings, patch(
        "app.api.routes.assistant.get_supabase_client", return_value=mock_db
    ), patch(
        "app.services.assistant.openai_assistant.OpenAIAssistantProvider.stream_response",
        new=fake_stream,
    ):
        mock_sec_settings.return_value.is_supabase_configured = True
        headers = {"Authorization": "Bearer valid-jwt"}

        # Empty message -> 400
        bad_resp = client.post(
            "/api/v1/assistant/conversations/conv-1/messages/stream",
            json={"content": "   "},
            headers=headers,
        )
        assert bad_resp.status_code == 400

        # Valid streaming request
        ok_resp = client.post(
            "/api/v1/assistant/conversations/conv-1/messages/stream",
            json={"content": "Suggest nearby attractions"},
            headers=headers,
        )
        assert ok_resp.status_code == 200
        assert "event: message_started" in ok_resp.text
        assert "event: assistant_text_delta" in ok_resp.text
        assert "event: message_completed" in ok_resp.text
