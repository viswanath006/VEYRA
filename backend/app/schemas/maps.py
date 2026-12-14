from datetime import datetime
from typing import List, Literal, Optional
from pydantic import BaseModel, Field, field_validator


UserTransportMode = Literal["car", "bus", "train"]


class PlaceSuggestion(BaseModel):
    placeId: str
    name: str
    formattedAddress: str
    secondaryText: Optional[str] = None


class PlaceDetails(BaseModel):
    placeId: str
    name: str
    formattedAddress: str
    latitude: float = Field(..., ge=-90.0, le=90.0)
    longitude: float = Field(..., ge=-180.0, le=180.0)


class LocationPoint(BaseModel):
    placeId: Optional[str] = None
    name: Optional[str] = None
    formattedAddress: Optional[str] = None
    latitude: float = Field(..., ge=-90.0, le=90.0)
    longitude: float = Field(..., ge=-180.0, le=180.0)


class RouteModifiersInput(BaseModel):
    avoidTolls: bool = False
    avoidHighways: bool = False
    avoidFerries: bool = False


class RouteComputeRequest(BaseModel):
    origin: LocationPoint
    destination: LocationPoint
    mode: UserTransportMode = "car"
    departureTime: Optional[datetime] = None
    arrivalTime: Optional[datetime] = None
    routeModifiers: Optional[RouteModifiersInput] = None
    includeAlternatives: bool = True

    @field_validator("departureTime", "arrivalTime")
    @classmethod
    def require_timezone_aware(cls, value: Optional[datetime]) -> Optional[datetime]:
        if value is not None and value.tzinfo is None:
            raise ValueError("Timestamps must be timezone-aware (ISO 8601 with offset or Z).")
        return value


class RouteCompareRequest(BaseModel):
    origin: LocationPoint
    destination: LocationPoint
    requestedModes: List[UserTransportMode] = Field(
        default_factory=lambda: ["car", "bus", "train"], min_length=1, max_length=3
    )
    departureTime: Optional[datetime] = None
    routeModifiers: Optional[RouteModifiersInput] = None

    @field_validator("departureTime")
    @classmethod
    def require_timezone_aware(cls, value: Optional[datetime]) -> Optional[datetime]:
        if value is not None and value.tzinfo is None:
            raise ValueError("departureTime must be timezone-aware (ISO 8601 with offset or Z).")
        return value


class TransitLineInfo(BaseModel):
    name: Optional[str] = None
    shortName: Optional[str] = None
    vehicleType: Optional[str] = None
    vehicleName: Optional[str] = None
    agencyName: Optional[str] = None


class TransitStepDetails(BaseModel):
    departureStop: Optional[str] = None
    arrivalStop: Optional[str] = None
    departureTime: Optional[str] = None
    arrivalTime: Optional[str] = None
    stopCount: Optional[int] = None
    headsign: Optional[str] = None
    line: Optional[TransitLineInfo] = None


class RouteStep(BaseModel):
    stepIndex: int
    travelMode: str
    instruction: Optional[str] = None
    distanceMeters: Optional[int] = None
    durationSeconds: Optional[int] = None
    durationFormatted: Optional[str] = None
    transitDetails: Optional[TransitStepDetails] = None


class RouteLeg(BaseModel):
    legIndex: int
    distanceMeters: Optional[int] = None
    distanceKilometers: Optional[float] = None
    durationSeconds: Optional[int] = None
    durationFormatted: Optional[str] = None
    staticDurationSeconds: Optional[int] = None
    startLocation: Optional[LocationPoint] = None
    endLocation: Optional[LocationPoint] = None
    steps: List[RouteStep] = []


class TransitDetailsSummary(BaseModel):
    transfers: int = 0
    walkingSegments: int = 0
    transitSegments: int = 0
    boardingStop: Optional[str] = None
    arrivalStop: Optional[str] = None
    vehicleTypes: List[str] = []
    isMixedTransit: bool = False


class NormalizedRoute(BaseModel):
    routeId: str
    travelMode: str
    requestedMode: UserTransportMode
    effectiveTransitType: Optional[Literal["bus", "train", "mixed_public_transit"]] = None
    isScheduleBased: bool = False
    scheduleNotice: Optional[str] = None
    summary: Optional[str] = None
    distanceMeters: Optional[int] = None
    distanceKilometers: Optional[float] = None
    durationSeconds: Optional[int] = None
    durationFormatted: Optional[str] = None
    staticDurationSeconds: Optional[int] = None
    encodedPolyline: Optional[str] = None
    legs: List[RouteLeg] = []
    steps: List[RouteStep] = []
    departureTime: Optional[str] = None
    arrivalTime: Optional[str] = None
    transitDetails: Optional[TransitDetailsSummary] = None
    provider: str = "google_maps"
    computedAt: str


class ModeComparisonResult(BaseModel):
    mode: UserTransportMode
    status: Literal["available", "unavailable", "unsupported"]
    message: Optional[str] = None
    isScheduleBased: bool = False
    scheduleNotice: Optional[str] = None
    routes: List[NormalizedRoute] = []
