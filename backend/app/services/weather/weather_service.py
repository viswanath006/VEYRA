from app.schemas.itinerary import GeneratedItinerary
from app.schemas.weather import WeatherForecastResponse
from app.services.weather.weather_normalizer import normalize_openweather
from app.services.weather.weather_provider import WeatherProvider
from app.services.weather.weather_validator import WeatherValidator


class WeatherService:
    def __init__(self, provider: WeatherProvider, validator: WeatherValidator | None = None):
        self.provider = provider
        self.validator = validator or WeatherValidator()

    async def get_forecast(
        self,
        latitude: float,
        longitude: float,
        itinerary: GeneratedItinerary | None = None,
    ) -> WeatherForecastResponse:
        raw = await self.provider.fetch_onecall_raw(latitude, longitude)
        normalized = normalize_openweather(
            raw=raw,
            latitude=latitude,
            longitude=longitude,
            provider_name=self.provider.provider_name,
        )
        normalized.dayInsights = self.validator.build_day_insights(
            normalized, itinerary
        )
        return normalized
