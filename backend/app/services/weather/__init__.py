from app.services.weather.openweather_provider import OpenWeatherProvider
from app.services.weather.weather_service import WeatherService


def get_weather_service() -> WeatherService:
    return WeatherService(OpenWeatherProvider())
