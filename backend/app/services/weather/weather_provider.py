from abc import ABC, abstractmethod
from typing import Any, Dict


class WeatherProviderError(Exception):
    def __init__(self, message: str, status_code: int = 502, code: str = "WEATHER_ERROR"):
        self.message = message
        self.status_code = status_code
        self.code = code
        super().__init__(message)


class WeatherConfigurationError(WeatherProviderError):
    def __init__(self, message: str = "Weather API key is not configured."):
        super().__init__(message, status_code=503, code="WEATHER_NOT_CONFIGURED")


class WeatherRateLimitError(WeatherProviderError):
    def __init__(self, message: str = "Weather API rate limit exceeded."):
        super().__init__(message, status_code=429, code="WEATHER_RATE_LIMITED")


class WeatherTimeoutError(WeatherProviderError):
    def __init__(self, message: str = "Weather provider request timed out."):
        super().__init__(message, status_code=504, code="WEATHER_TIMEOUT")


class WeatherProvider(ABC):
    provider_name: str = "base"

    @abstractmethod
    async def fetch_onecall_raw(self, latitude: float, longitude: float) -> Dict[str, Any]:
        ...
