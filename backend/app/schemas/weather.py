from typing import List, Literal, Optional
from pydantic import BaseModel, Field
from app.schemas.itinerary import GeneratedItinerary


class CurrentWeather(BaseModel):
    temperatureC: Optional[float] = None
    feelsLikeC: Optional[float] = None
    humidityPercent: Optional[int] = None
    windSpeedMps: Optional[float] = None
    cloudCoverPercent: Optional[int] = None
    condition: Optional[str] = None
    description: Optional[str] = None
    rainMm1h: Optional[float] = None


class HourlyForecast(BaseModel):
    dtIso: str
    localTime: str
    temperatureC: Optional[float] = None
    precipitationProbability: Optional[float] = None
    rainMm: Optional[float] = None
    condition: Optional[str] = None
    description: Optional[str] = None


class DailyForecast(BaseModel):
    date: str
    tempMinC: Optional[float] = None
    tempMaxC: Optional[float] = None
    precipitationProbability: Optional[float] = None
    rainMm: Optional[float] = None
    condition: Optional[str] = None
    description: Optional[str] = None


class WeatherAlert(BaseModel):
    senderName: Optional[str] = None
    event: str
    startIso: str
    endIso: str
    description: str


class WeatherActivityInsight(BaseModel):
    dayNumber: int
    date: str
    forecastAvailable: bool
    summary: str
    conflicts: List[str] = Field(default_factory=list)
    recommendations: List[str] = Field(default_factory=list)


class WeatherForecastResponse(BaseModel):
    provider: str = "openweather"
    latitude: float
    longitude: float
    timezone: Optional[str] = None
    retrievedAt: str
    current: Optional[CurrentWeather] = None
    hourly: List[HourlyForecast] = Field(default_factory=list)
    daily: List[DailyForecast] = Field(default_factory=list)
    alerts: List[WeatherAlert] = Field(default_factory=list)
    dayInsights: List[WeatherActivityInsight] = Field(default_factory=list)


class WeatherForecastRequest(BaseModel):
    latitude: float = Field(..., ge=-90.0, le=90.0)
    longitude: float = Field(..., ge=-180.0, le=180.0)
    itinerary: Optional[GeneratedItinerary] = None


class PackingItemSchema(BaseModel):
    id: str
    name: str
    category: Literal["Clothing", "Travel Essentials", "Activity-Specific", "Weather-Specific"]
    reason: str
    packed: bool = False
    isCustom: bool = False


class PackingGenerateRequest(BaseModel):
    durationDays: int = Field(3, ge=1, le=30)
    transportMode: str = "train"
    interests: List[str] = Field(default_factory=list)
    weatherSummary: Optional[WeatherForecastResponse] = None
    itinerary: Optional[GeneratedItinerary] = None


class PackingChecklistResponse(BaseModel):
    items: List[PackingItemSchema]
    totalCount: int
