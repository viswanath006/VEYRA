import asyncio
from datetime import date, datetime, timedelta, timezone
from decimal import Decimal
from types import SimpleNamespace
from unittest.mock import MagicMock
from fastapi import HTTPException
from fastapi.testclient import TestClient
from app.main import app
from app.schemas.trips import (
    HydratedTripResponse,
    ShareLinkCreateRequest,
    TripExpenseRecord,
    TripNoteRecord,
    TripPackingItemRecord,
    TripSummary,
)
from app.services.trips.trip_export_service import TripExportService
from app.services.trips.trip_hydration import TripHydrationService
from app.services.trips.trip_lifecycle import evaluate_trip_status
from app.services.trips.trip_sharing_service import (
    TripSharingService,
    hash_share_token,
)
from app.services.trips.trip_validation import validate_attachment_file

client = TestClient(app)


def test_trip_endpoints_require_auth():
    assert client.get("/api/v1/trips").status_code == 401
    assert client.post("/api/v1/trips/trip-1/archive").status_code == 401
    assert client.get("/api/v1/trips/trip-1/export/pdf").status_code == 401


def test_trip_lifecycle_status_evaluation():
    today = date.today()
    future_dep = (today + timedelta(days=5)).isoformat()
    future_ret = (today + timedelta(days=8)).isoformat()
    past_dep = (today - timedelta(days=10)).isoformat()
    past_ret = (today - timedelta(days=5)).isoformat()
    curr_dep = (today - timedelta(days=1)).isoformat()
    curr_ret = (today + timedelta(days=2)).isoformat()

    assert evaluate_trip_status("planned", future_dep, future_ret) == "planned"
    assert evaluate_trip_status("planned", curr_dep, curr_ret) == "ongoing"
    assert evaluate_trip_status("planned", past_dep, past_ret) == "completed"
    # Archived status must never be overwritten automatically
    assert evaluate_trip_status("archived", future_dep, future_ret) == "archived"


def test_attachment_magic_bytes_and_size_validation():
    # Valid PDF
    validate_attachment_file("ticket.pdf", "application/pdf", b"%PDF-1.4\n...")

    # Executable disguised as PDF -> rejected 400
    try:
        validate_attachment_file("malware.pdf", "application/pdf", b"MZ\x90\x00...")
        assert False, "Expected 400 for invalid PDF magic bytes"
    except HTTPException as exc:
        assert exc.status_code == 400

    # Unsupported MIME -> rejected 400
    try:
        validate_attachment_file("script.exe", "application/x-msdownload", b"MZ")
        assert False, "Expected 400 for disallowed MIME type"
    except HTTPException as exc:
        assert exc.status_code == 400


def test_trip_sharing_hashing_expiry_and_revocation():
    svc = TripSharingService()
    mock_db = MagicMock()
    mock_db.table.return_value.insert.return_value.execute.return_value = SimpleNamespace(
        data=[
            {
                "id": "share-1",
                "trip_id": "trip-1",
                "include_itinerary": True,
                "include_budget": False,
                "include_notes": False,
                "expires_at": (datetime.now(timezone.utc) + timedelta(hours=72)).isoformat(),
                "revoked_at": None,
                "created_at": datetime.now(timezone.utc).isoformat(),
            }
        ]
    )

    created = svc.create_share_link(
        mock_db, "user-1", "trip-1", ShareLinkCreateRequest()
    )
    assert len(created.share_token) >= 32
    inserted_payload = mock_db.table.return_value.insert.call_args[0][0]
    assert inserted_payload["token_hash"] == hash_share_token(created.share_token)
    assert inserted_payload["token_hash"] != created.share_token

    # Revoked share link -> 410
    revoked_db = MagicMock()
    revoked_db.table.return_value.select.return_value.eq.return_value.maybe_single.return_value.execute.return_value = SimpleNamespace(
        data={
            "id": "share-1",
            "trip_id": "trip-1",
            "revoked_at": datetime.now(timezone.utc).isoformat(),
        }
    )
    try:
        asyncio.run(svc.resolve_public_share(revoked_db, "a" * 32))
        assert False, "Expected 410 for revoked share link"
    except HTTPException as exc:
        assert exc.status_code == 410


def test_hydration_preserves_trip_when_provider_unavailable_and_pdf_export():
    mock_disc = MagicMock()
    mock_disc.get_place_details.side_effect = Exception("Provider unavailable")
    hydration = TripHydrationService(mock_disc)

    days = asyncio.run(
        hydration.hydrate_days(
            [
                {
                    "id": "d1",
                    "day_number": 1,
                    "trip_date": "2026-12-20",
                    "title": "Day 1",
                    "theme": "Heritage",
                    "user_notes": "Start early",
                    "activities": [
                        {
                            "id": "a1",
                            "place_id": "ChIJ_test_id",
                            "activity_type": "sightseeing",
                            "display_order": 0,
                            "user_selected_time_start": "09:30:00",
                            "user_selected_time_end": "11:00:00",
                        }
                    ],
                }
            ]
        )
    )
    assert len(days) == 1
    assert days[0].activities[0].provider_status == "unavailable"
    assert days[0].activities[0].place_id == "ChIJ_test_id"

    hydrated = HydratedTripResponse(
        trip=TripSummary(
            id="11111111-1111-1111-1111-111111111111",
            title="Hyderabad Heritage Escape",
            destination_place_id="ChIJx9Lr6tqZyzsRwvu8",
            departure_date="2026-12-20",
            return_date="2026-12-22",
            duration_days=3,
            destination_timezone="Asia/Kolkata",
            traveller_count=2,
            intercity_transport="train",
            local_transport="mixed",
            budget_preference="Moderate",
            budget_currency="INR",
            travel_pace="balanced",
            status="planned",
            itinerary_version=1,
            created_at="2026-12-14T10:00:00Z",
            updated_at="2026-12-14T10:00:00Z",
        ),
        days=days,
        expenses=[
            TripExpenseRecord(
                id="e1",
                trip_id="11111111-1111-1111-1111-111111111111",
                title="Train Tickets",
                category="Transport",
                amount=Decimal("2400.00"),
                currency="INR",
                expense_date="2026-12-20",
                payer_label="Elena",
                notes="",
                source_type="user_entered",
                created_at="2026-12-14T10:00:00Z",
                updated_at="2026-12-14T10:00:00Z",
            )
        ],
        packing_items=[
            TripPackingItemRecord(
                id="pk1",
                trip_id="11111111-1111-1111-1111-111111111111",
                category="Travel Essentials",
                item_name="Portable Charger",
                is_packed=True,
                is_custom=False,
                display_order=0,
            )
        ],
        notes=[
            TripNoteRecord(
                id="n1",
                trip_id="11111111-1111-1111-1111-111111111111",
                title="Reminder",
                content="Carry water bottle",
                note_type="reminder",
                created_at="2026-12-14T10:00:00Z",
                updated_at="2026-12-14T10:00:00Z",
            )
        ],
    )

    pdf_bytes = TripExportService().generate_pdf(hydrated)
    assert pdf_bytes.startswith(b"%PDF-")
    assert len(pdf_bytes) > 1000
