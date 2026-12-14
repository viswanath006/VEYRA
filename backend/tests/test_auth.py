from types import SimpleNamespace
from unittest.mock import MagicMock, patch
from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)


def test_health_endpoint_remains_public():
    response = client.get("/api/v1/health")
    assert response.status_code == 200
    body = response.json()
    assert body["success"] is True
    assert body["data"]["status"] == "healthy"
    assert body["data"]["api_available"] is True


def test_me_requires_authorization_header():
    response = client.get("/api/v1/me")
    assert response.status_code == 401
    body = response.json()
    assert body["success"] is False


def test_me_rejects_malformed_bearer_header():
    response = client.get("/api/v1/me", headers={"Authorization": "Token abc123"})
    assert response.status_code == 401


def test_me_rejects_invalid_token_when_supabase_configured():
    mock_client = MagicMock()
    mock_client.auth.get_user.side_effect = Exception("Invalid JWT")

    with patch("app.core.security.get_supabase_client", return_value=mock_client), patch(
        "app.core.security.get_settings"
    ) as mock_settings:
        mock_settings.return_value.is_supabase_configured = True
        response = client.get(
            "/api/v1/me", headers={"Authorization": "Bearer expired-or-invalid-token"}
        )

    assert response.status_code == 401
    assert response.json()["success"] is False


def test_me_returns_verified_user_when_token_is_valid():
    mock_user = SimpleNamespace(
        id="11111111-1111-1111-1111-111111111111",
        email="elena@veyra.travel",
        user_metadata={"full_name": "Elena Vance"},
        email_confirmed_at="2026-12-14T08:00:00Z",
        created_at="2026-12-14T07:55:00Z",
        last_sign_in_at="2026-12-14T08:10:00Z",
    )
    mock_client = MagicMock()
    mock_client.auth.get_user.return_value = SimpleNamespace(user=mock_user)

    with patch("app.core.security.get_supabase_client", return_value=mock_client), patch(
        "app.core.security.get_settings"
    ) as mock_settings:
        mock_settings.return_value.is_supabase_configured = True
        response = client.get(
            "/api/v1/me", headers={"Authorization": "Bearer valid-supabase-jwt"}
        )

    assert response.status_code == 200
    body = response.json()
    assert body["success"] is True
    assert body["data"]["id"] == "11111111-1111-1111-1111-111111111111"
    assert body["data"]["email"] == "elena@veyra.travel"
    assert body["data"]["full_name"] == "Elena Vance"
    assert body["data"]["email_verified"] is True
