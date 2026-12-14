from datetime import datetime, timedelta, timezone
from unittest.mock import AsyncMock, patch
from fastapi.testclient import TestClient
from app.main import app
from app.services.maps.base_provider import (
    MapsConfigurationError,
    MapsProviderError,
    MapsTimeoutError,
    NoRouteFoundError,
)

client = TestClient(app)

SAMPLE_ORIGIN = {
    "placeId": "ChIJwe1EZjDG5zsRaYxkjY_tpF0",
    "name": "Mumbai",
    "formattedAddress": "Mumbai, Maharashtra, India",
    "latitude": 19.076,
    "longitude": 72.8777,
}

SAMPLE_DESTINATION = {
    "placeId": "ChIJARFGzyg6wjsR3G2C9t6L9pE",
    "name": "Pune",
    "formattedAddress": "Pune, Maharashtra, India",
    "latitude": 18.5204,
    "longitude": 73.8567,
}


def _future_iso(days: int = 2) -> str:
    return (datetime.now(timezone.utc) + timedelta(days=days)).isoformat()


def _sample_drive_raw():
    return [
        {
            "duration": "10200s",
            "staticDuration": "9600s",
            "distanceMeters": 148500,
            "description": "Mumbai - Pune Expy",
            "polyline": {"encodedPolyline": "abcd_efgh"},
            "legs": [
                {
                    "distanceMeters": 148500,
                    "duration": "10200s",
                    "staticDuration": "9600s",
                    "startLocation": {"latLng": {"latitude": 19.076, "longitude": 72.8777}},
                    "endLocation": {"latLng": {"latitude": 18.5204, "longitude": 73.8567}},
                    "steps": [
                        {
                            "travelMode": "DRIVE",
                            "distanceMeters": 148500,
                            "staticDuration": "9600s",
                            "navigationInstruction": {"instructions": "Take Mumbai - Pune Expy"},
                        }
                    ],
                }
            ],
        }
    ]


def _sample_transit_raw(vehicle_types):
    steps = [
        {
            "travelMode": "WALK",
            "distanceMeters": 350,
            "staticDuration": "240s",
            "navigationInstruction": {"instructions": "Walk to station"},
        }
    ]
    for idx, vt in enumerate(vehicle_types):
        steps.append(
            {
                "travelMode": "TRANSIT",
                "distanceMeters": 45000,
                "staticDuration": "3600s",
                "transitDetails": {
                    "stopDetails": {
                        "departureStop": {"name": f"Stop A{idx}"},
                        "arrivalStop": {"name": f"Stop B{idx}"},
                        "departureTime": "2026-12-16T09:00:00Z",
                        "arrivalTime": "2026-12-16T10:00:00Z",
                    },
                    "stopCount": 5,
                    "headsign": "Express",
                    "transitLine": {
                        "name": f"Line {vt}",
                        "nameShort": vt[:3],
                        "vehicle": {"type": vt, "name": {"text": vt}},
                        "agencies": [{"name": "Transit Corp"}],
                    },
                },
            }
        )
    return [
        {
            "duration": "11400s",
            "staticDuration": "11400s",
            "distanceMeters": 152000,
            "polyline": {"encodedPolyline": "wxyz_1234"},
            "legs": [
                {
                    "distanceMeters": 152000,
                    "duration": "11400s",
                    "staticDuration": "11400s",
                    "steps": steps,
                }
            ],
        }
    ]


def test_place_autocomplete_success():
    mock_resp = {
        "suggestions": [
            {
                "placePrediction": {
                    "placeId": "ChIJwe1EZjDG5zsRaYxkjY_tpF0",
                    "text": {"text": "Mumbai, Maharashtra, India"},
                    "structuredFormat": {
                        "mainText": {"text": "Mumbai"},
                        "secondaryText": {"text": "Maharashtra, India"},
                    },
                }
            }
        ]
    }
    with patch(
        "app.services.maps.google_maps_provider.GoogleMapsProvider._get_api_key",
        return_value="test-key",
    ), patch(
        "app.services.maps.google_maps_provider.GoogleMapsProvider._request_with_retry",
        new=AsyncMock(return_value=mock_resp),
    ):
        resp = client.get("/api/v1/places/autocomplete?q=Mumbai&session_token=tok1")
    assert resp.status_code == 200
    data = resp.json()["data"]
    assert len(data) == 1
    assert data[0]["name"] == "Mumbai"


def test_invalid_place_query():
    resp = client.get("/api/v1/places/autocomplete?q=a")
    assert resp.status_code == 422


def test_place_detail_lookup():
    mock_resp = {
        "id": "ChIJwe1EZjDG5zsRaYxkjY_tpF0",
        "displayName": {"text": "Mumbai"},
        "formattedAddress": "Mumbai, Maharashtra, India",
        "location": {"latitude": 19.076, "longitude": 72.8777},
    }
    with patch(
        "app.services.maps.google_maps_provider.GoogleMapsProvider._get_api_key",
        return_value="test-key",
    ), patch(
        "app.services.maps.google_maps_provider.GoogleMapsProvider._request_with_retry",
        new=AsyncMock(return_value=mock_resp),
    ):
        resp = client.get("/api/v1/places/ChIJwe1EZjDG5zsRaYxkjY_tpF0")
    assert resp.status_code == 200
    assert resp.json()["data"]["latitude"] == 19.076


def test_car_route_calculation():
    with patch(
        "app.services.maps.google_maps_provider.GoogleMapsProvider.compute_routes_raw",
        new=AsyncMock(return_value=_sample_drive_raw()),
    ):
        resp = client.post(
            "/api/v1/routes/compute",
            json={
                "origin": SAMPLE_ORIGIN,
                "destination": SAMPLE_DESTINATION,
                "mode": "car",
                "departureTime": _future_iso(1),
            },
        )
    assert resp.status_code == 200
    route = resp.json()["data"][0]
    assert route["distanceKilometers"] == 148.5
    assert route["durationSeconds"] == 10200
    assert route["durationFormatted"] == "2h 50m"
    assert route["encodedPolyline"] == "abcd_efgh"


def test_bus_and_mixed_transit_handling():
    # Pure bus
    with patch(
        "app.services.maps.google_maps_provider.GoogleMapsProvider.compute_routes_raw",
        new=AsyncMock(return_value=_sample_transit_raw(["BUS"])),
    ):
        resp_bus = client.post(
            "/api/v1/routes/compute",
            json={
                "origin": SAMPLE_ORIGIN,
                "destination": SAMPLE_DESTINATION,
                "mode": "bus",
                "departureTime": _future_iso(2),
            },
        )
    assert resp_bus.status_code == 200
    assert resp_bus.json()["data"][0]["effectiveTransitType"] == "bus"

    # Mixed bus + train -> must be labeled mixed_public_transit
    with patch(
        "app.services.maps.google_maps_provider.GoogleMapsProvider.compute_routes_raw",
        new=AsyncMock(return_value=_sample_transit_raw(["BUS", "HEAVY_RAIL"])),
    ):
        resp_mixed = client.post(
            "/api/v1/routes/compute",
            json={
                "origin": SAMPLE_ORIGIN,
                "destination": SAMPLE_DESTINATION,
                "mode": "train",
                "departureTime": _future_iso(2),
            },
        )
    assert resp_mixed.status_code == 200
    r = resp_mixed.json()["data"][0]
    assert r["effectiveTransitType"] == "mixed_public_transit"
    assert r["transitDetails"]["isMixedTransit"] is True


def test_unsupported_future_transit_date_returns_indicative_notice():
    with patch(
        "app.services.maps.google_maps_provider.GoogleMapsProvider.compute_routes_raw",
        new=AsyncMock(return_value=_sample_transit_raw(["HEAVY_RAIL"])),
    ):
        resp = client.post(
            "/api/v1/routes/compute",
            json={
                "origin": SAMPLE_ORIGIN,
                "destination": SAMPLE_DESTINATION,
                "mode": "train",
                "departureTime": _future_iso(60),
            },
        )
    assert resp.status_code == 200
    r = resp.json()["data"][0]
    assert r["isScheduleBased"] is False
    assert "30 days" in (r["scheduleNotice"] or "")


def test_compare_modes_partial_failure_preserves_other_modes():
    async def mock_compute_raw(**kwargs):
        if kwargs.get("travel_mode") == "TRANSIT":
            raise NoRouteFoundError()
        return _sample_drive_raw()

    with patch(
        "app.services.maps.google_maps_provider.GoogleMapsProvider.compute_routes_raw",
        new=AsyncMock(side_effect=mock_compute_raw),
    ):
        resp = client.post(
            "/api/v1/routes/compare",
            json={
                "origin": SAMPLE_ORIGIN,
                "destination": SAMPLE_DESTINATION,
                "requestedModes": ["car", "bus", "train"],
                "departureTime": _future_iso(2),
            },
        )
    assert resp.status_code == 200
    results = {item["mode"]: item for item in resp.json()["data"]}
    assert results["car"]["status"] == "available"
    assert results["bus"]["status"] == "unavailable"
    assert results["train"]["status"] == "unavailable"


def test_missing_api_key_timeout_and_invalid_provider_errors():
    with patch(
        "app.services.maps.google_maps_provider.GoogleMapsProvider.autocomplete_places",
        new=AsyncMock(side_effect=MapsConfigurationError()),
    ):
        assert client.get("/api/v1/places/autocomplete?q=Delhi").status_code == 503

    with patch(
        "app.services.maps.google_maps_provider.GoogleMapsProvider.compute_routes_raw",
        new=AsyncMock(side_effect=MapsTimeoutError()),
    ):
        resp = client.post(
            "/api/v1/routes/compute",
            json={"origin": SAMPLE_ORIGIN, "destination": SAMPLE_DESTINATION, "mode": "car"},
        )
        assert resp.status_code == 504

    with patch(
        "app.services.maps.google_maps_provider.GoogleMapsProvider.compute_routes_raw",
        new=AsyncMock(side_effect=MapsProviderError("Malformed upstream payload")),
    ):
        resp = client.post(
            "/api/v1/routes/compute",
            json={"origin": SAMPLE_ORIGIN, "destination": SAMPLE_DESTINATION, "mode": "car"},
        )
        assert resp.status_code == 502


def test_phase1_and_phase2_endpoints_remain_intact():
    assert client.get("/api/v1/health").status_code == 200
    assert client.get("/api/v1/me").status_code == 401
