from typing import List
from fastapi import APIRouter, Depends, Query
from app.core.rate_limit import enforce_maps_rate_limit
from app.schemas.response import ApiResponse
from app.schemas.weather import (
    WeatherAlert,
    WeatherForecastRequest,
    WeatherForecastResponse,
)
from app.services.weather import get_weather_service
from app.services.weather.weather_service import WeatherService

router = APIRouter(
    prefix="/weather",
    tags=["Weather"],
    dependencies=[Depends(enforce_maps_rate_limit)],
)


@router.post("/forecast", response_model=ApiResponse[WeatherForecastResponse])
async def get_weather_forecast(
    payload: WeatherForecastRequest,
    service: WeatherService = Depends(get_weather_service),
) -> ApiResponse[WeatherForecastResponse]:
    forecast = await service.get_forecast(
        latitude=payload.latitude,
        longitude=payload.longitude,
        itinerary=payload.itinerary,
    )
    return ApiResponse(message="Weather forecast retrieved", data=forecast)


@router.get("/alerts", response_model=ApiResponse[List[WeatherAlert]])
async def get_weather_alerts(
    lat: float = Query(..., ge=-90.0, le=90.0),
    lng: float = Query(..., ge=-180.0, le=180.0),
    service: WeatherService = Depends(get_weather_service),
) -> ApiResponse[List[WeatherAlert]]:
    forecast = await service.get_forecast(latitude=lat, longitude=lng)
    return ApiResponse(message="Weather alerts retrieved", data=forecast.alerts)
