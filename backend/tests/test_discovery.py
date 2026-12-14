from types import SimpleNamespace
from unittest.mock import AsyncMock, MagicMock, patch
from fastapi.testclient import TestClient
from app.main import app
from app.services.maps.base_provider import (
    MapsConfigurationError,
    MapsRateLimitError,
    MapsTimeoutError,
)

client = TestClient(app)


def _sample_place_raw(place_id="place_1", name="Charminar", rating=4.6, with_photo=True):
    item = {
        "id": place_id,
        "displayName": {"text": name},
        "formattedAddress": "Charminar Rd, Hyderabad, Telangana",
        "location": {"latitude": 17.3616, "longitude": 78.4747},
        "primaryType": "historical_landmark",
        "primaryTypeDisplayName": {"text": "Historical Landmark"},
        "types": ["historical_landmark", "tourist_attraction"],
        "userRatingCount": 12000,
    }
    if rating is not None:
        item["rating"] = rating
    if with_photo:
        item["photos"] = [
            {
                "name": "places/place_1/photos/photo_abc",
                "widthPx": 1200,
                "heightPx": 800,
                "authorAttributions": [{"displayName": "A. Photographer"}],
            }
        ]
    return item


def test_discovery_categories():
    resp = client.get("/api/v1/discovery/categories")
    assert resp.status_code == 200
    ids = [c["id"] for c in resp.json()["data"]]
    assert "nature" in ids
    assert "beaches" in ids
    assert "food_and_culture" in ids


def test_nearby_search_and_deduplication():
    raw_payload = {
        "places": [
            _sample_place_raw("p1", "Golconda Fort"),
            _sample_place_raw("p1", "Golconda Fort Duplicate"),
            _sample_place_raw("p2", "KBR National Park", rating=None, with_photo=False),
        ]
    }
    with patch(
        "app.services.discovery.google_places_discovery.GooglePlacesDiscoveryProvider.search_nearby_raw",
        new=AsyncMock(return_value=raw_payload),
    ):
        resp = client.get(
            "/api/v1/discovery/search?category=historical&lat=17.385&lng=78.4867&radius=15000"
        )
    assert resp.status_code == 200
    data = resp.json()["data"]
    assert data["searchMethod"] == "nearby"
    assert len(data["places"]) == 2
    # Missing rating must remain None, never 0
    assert data["places"][1]["rating"] is None
    assert data["places"][1]["photos"] == []


def test_text_search_with_query_and_pagination():
    raw_payload = {
        "places": [_sample_place_raw("p3", "Araku Waterfalls")],
        "nextPageToken": "next_page_tok",
    }
    with patch(
        "app.services.discovery.google_places_discovery.GooglePlacesDiscoveryProvider.search_text_raw",
        new=AsyncMock(return_value=raw_payload),
    ):
        resp = client.get(
            "/api/v1/discovery/search?query=waterfalls+near+Araku+Valley&category=nature"
        )
    assert resp.status_code == 200
    data = resp.json()["data"]
    assert data["searchMethod"] == "text"
    assert data["nextPageToken"] == "next_page_tok"
    assert "/api/v1/discovery/photos?name=" in data["places"][0]["photos"][0]["proxyUrl"]


def test_place_details_and_opening_hours():
    raw_details = _sample_place_raw("p1", "Charminar")
    raw_details["currentOpeningHours"] = {
        "openNow": True,
        "weekdayDescriptions": ["Monday: 9:30 AM – 5:30 PM"],
    }
    with patch(
        "app.services.discovery.google_places_discovery.GooglePlacesDiscoveryProvider.get_place_details_raw",
        new=AsyncMock(return_value=raw_details),
    ):
        resp = client.get("/api/v1/discovery/places/p1")
    assert resp.status_code == 200
    place = resp.json()["data"]
    assert place["currentOpeningHours"]["openNow"] is True
    assert place["photos"][0]["authorAttributions"][0]["displayName"] == "A. Photographer"


def test_photo_proxy_and_invalid_photo_name():
    # Invalid photo resource format
    resp_bad = client.get("/api/v1/discovery/photos?name=invalid/path")
    assert resp_bad.status_code == 400

    # Valid photo resource
    with patch(
        "app.services.discovery.google_places_discovery.GooglePlacesDiscoveryProvider.fetch_photo_bytes",
        new=AsyncMock(return_value=(b"jpegbytes", "image/jpeg")),
    ):
        resp_ok = client.get(
            "/api/v1/discovery/photos?name=places/place_1/photos/photo_abc&max_width=800"
        )
    assert resp_ok.status_code == 200
    assert resp_ok.content == b"jpegbytes"


def test_discovery_error_handling():
    with patch(
        "app.services.discovery.google_places_discovery.GooglePlacesDiscoveryProvider.search_text_raw",
        new=AsyncMock(side_effect=MapsConfigurationError()),
    ):
        assert client.get("/api/v1/discovery/search?query=Hyderabad").status_code == 503

    with patch(
        "app.services.discovery.google_places_discovery.GooglePlacesDiscoveryProvider.search_text_raw",
        new=AsyncMock(side_effect=MapsRateLimitError()),
    ):
        assert client.get("/api/v1/discovery/search?query=Hyderabad").status_code == 429

    with patch(
        "app.services.discovery.google_places_discovery.GooglePlacesDiscoveryProvider.search_text_raw",
        new=AsyncMock(side_effect=MapsTimeoutError()),
    ):
        assert client.get("/api/v1/discovery/search?query=Hyderabad").status_code == 504


def test_saved_places_requires_auth():
    assert client.get("/api/v1/saved-places").status_code == 401
    assert (
        client.post("/api/v1/saved-places", json={"place_id": "place_1"}).status_code
        == 401
    )
    assert client.delete("/api/v1/saved-places/place_1").status_code == 401


def test_saved_places_crud_with_authenticated_user():
    mock_user = SimpleNamespace(
        id="11111111-1111-1111-1111-111111111111",
        email="user_a@veyra.test",
        user_metadata={"full_name": "User A"},
        email_confirmed_at="2026-12-14T08:00:00Z",
    )

    mock_auth_client = MagicMock()
    mock_auth_client.auth.get_user.return_value = SimpleNamespace(user=mock_user)

    mock_db_client = MagicMock()
    table_mock = mock_db_client.table.return_value
    table_mock.upsert.return_value.execute.return_value = SimpleNamespace(
        data=[
            {
                "id": "sp-1",
                "place_id": "place_1",
                "created_at": "2026-12-14T09:00:00Z",
            }
        ]
    )
    table_mock.select.return_value.eq.return_value.order.return_value.execute.return_value = SimpleNamespace(
        data=[
            {
                "id": "sp-1",
                "place_id": "place_1",
                "created_at": "2026-12-14T09:00:00Z",
            }
        ]
    )
    table_mock.delete.return_value.eq.return_value.eq.return_value.execute.return_value = SimpleNamespace(
        data=[]
    )

    with patch("app.core.security.get_supabase_client", return_value=mock_auth_client), patch(
        "app.core.security.get_settings"
    ) as mock_settings, patch(
        "app.api.routes.saved_places.get_supabase_client", return_value=mock_db_client
    ):
        mock_settings.return_value.is_supabase_configured = True
        headers = {"Authorization": "Bearer valid-jwt"}

        post_resp = client.post(
            "/api/v1/saved-places", json={"place_id": "place_1"}, headers=headers
        )
        assert post_resp.status_code == 201
        assert post_resp.json()["data"]["place_id"] == "place_1"

        get_resp = client.get("/api/v1/saved-places", headers=headers)
        assert get_resp.status_code == 200
        assert len(get_resp.json()["data"]) == 1

        del_resp = client.delete("/api/v1/saved-places/place_1", headers=headers)
        assert del_resp.status_code == 200
        assert del_resp.json()["data"]["removed"] is True
