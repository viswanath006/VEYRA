"""Pytest configuration ensuring unit tests are isolated from local .env API keys."""

import pytest

from app.core.config import get_settings


@pytest.fixture(autouse=True)
def isolate_provider_env(monkeypatch: pytest.MonkeyPatch):
    """Prevent local .env Geoapify key from overriding GoogleMapsProvider mocks in unit tests."""
    monkeypatch.setenv("GEOAPIFY_API_KEY", "")
    get_settings.cache_clear()
    yield
    get_settings.cache_clear()
