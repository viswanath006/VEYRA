import time
from typing import Any, Dict, Tuple
import httpx
from app.core.config import get_settings
from app.services.weather.weather_provider import (
    WeatherConfigurationError,
    WeatherProvider,
    WeatherProviderError,
    WeatherRateLimitError,
    WeatherTimeoutError,
)

OPENWEATHER_ONECALL_URL = "https://api.openweathermap.org/data/3.0/onecall"
WEATHER_CACHE_TTL_SECONDS = 900.0  # 15 minutes controlled cache

_WEATHER_CACHE: Dict[Tuple[float, float], Tuple[float, Dict[str, Any]]] = {}


class OpenWeatherProvider(WeatherProvider):
    """OpenWeather One Call API provider with controlled TTL caching."""

    provider_name = "openweather"

    def _get_api_key(self) -> str:
        settings = get_settings()
        if not settings.is_weather_configured:
            raise WeatherConfigurationError(
                "OpenWeather API key is not configured. Set OPENWEATHER_API_KEY in backend/.env."
            )
        return settings.OPENWEATHER_API_KEY

    async def fetch_onecall_raw(self, latitude: float, longitude: float) -> Dict[str, Any]:
        cache_key = (round(latitude, 2), round(longitude, 2))
        now = time.monotonic()
        cached = _WEATHER_CACHE.get(cache_key)
        if cached and (now - cached[0]) < WEATHER_CACHE_TTL_SECONDS:
            return cached[1]

        api_key = self._get_api_key()
        settings = get_settings()
        params = {
            "lat": str(latitude),
            "lon": str(longitude),
            "appid": api_key,
            "units": "metric",
            "exclude": "minutely",
        }

        try:
            async with httpx.AsyncClient(
                timeout=httpx.Timeout(settings.WEATHER_REQUEST_TIMEOUT)
            ) as client:
                resp = await client.get(OPENWEATHER_ONECALL_URL, params=params)
        except httpx.TimeoutException as exc:
            raise WeatherTimeoutError() from exc
        except httpx.RequestError as exc:
            raise WeatherProviderError("Unable to reach OpenWeather API.") from exc

        if resp.status_code == 429:
            raise WeatherRateLimitError()
        if resp.status_code in (401, 403):
            raise WeatherProviderError(
                "OpenWeather API key was rejected or lacks One Call subscription.",
                status_code=502,
                code="WEATHER_AUTH_ERROR",
            )
        if resp.status_code >= 400:
            raise WeatherProviderError(f"OpenWeather API returned HTTP {resp.status_code}.")

        try:
            data = resp.json()
        except ValueError as exc:
            raise WeatherProviderError("Malformed JSON returned by OpenWeather API.") from exc

        _WEATHER_CACHE[cache_key] = (now, data)
        return data
