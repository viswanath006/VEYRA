"""Phase 9 security headers, readiness, request-ID tracing, and production config tests."""

from fastapi.testclient import TestClient

from app.core.config import Settings
from app.core.monitoring import _sanitize_path
from app.main import app

client = TestClient(app)


def test_security_headers_and_request_id_present():
    res = client.get("/api/v1/health")
    assert res.status_code == 200
    assert res.headers.get("X-Request-ID")
    assert res.headers.get("X-Content-Type-Options") == "nosniff"
    assert res.headers.get("X-Frame-Options") == "SAMEORIGIN"
    assert res.headers.get("Referrer-Policy") == "strict-origin-when-cross-origin"


def test_readiness_endpoint_does_not_leak_secrets():
    res = client.get("/api/v1/ready")
    assert res.status_code == 200
    body = res.json()
    assert body["success"] is True
    assert body["data"]["ready"] is True
    raw_text = str(body)
    for forbidden in ("OPENAI_API_KEY", "SUPABASE_SERVICE_ROLE_KEY", "GOOGLE_MAPS_SERVER_API_KEY"):
        assert forbidden not in raw_text


def test_share_token_redacted_in_log_paths():
    sanitized = _sanitize_path("/api/v1/shared/trip/secret-raw-token-12345")
    assert "secret-raw-token-12345" not in sanitized
    assert sanitized == "/api/v1/shared/trip/[REDACTED]"


def test_production_readiness_validation_catches_insecure_defaults():
    insecure = Settings(
        ENVIRONMENT="production",
        DEBUG=True,
        CORS_ORIGINS="*",
        SUPABASE_URL="",
        SUPABASE_ANON_KEY="",
    )
    issues = insecure.validate_production_readiness()
    assert len(issues) >= 3
