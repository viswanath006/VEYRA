from datetime import date
from typing import List, Literal, Optional
from pydantic import BaseModel, Field, field_validator
from app.schemas.discovery import Place
from app.schemas.maps import LocationPoint, UserTransportMode

TravelPace = Literal["relaxed", "balanced", "packed"]
LocalTransportMode = Literal["walking", "public_transit", "car_taxi", "mixed"]
BudgetTier = Literal["Budget-friendly", "Moderate", "Premium"]
IndoorOutdoorPreference = Literal["balanced", "indoor", "outdoor"]
StylePreference = Literal["balanced", "family", "adventure"]


class TripBriefRequest(BaseModel):
    origin: LocationPoint
    destination: LocationPoint
    departureDate: date
    returnDate: date
    travellers: int = Field(2, ge=1, le=20)
    intercityTransport: UserTransportMode = "train"
    localTransport: LocalTransportMode = "mixed"
    budgetPreference: BudgetTier = "Moderate"
    interests: List[str] = Field(default_factory=lambda: ["Nature", "Food"], min_length=1, max_length=10)
    travelPace: TravelPace = "balanced"
    sightseeingStartTime: str = Field("09:00", pattern=r"^\d{2}:\d{2}$")
    sightseeingEndTime: str = Field("20:00", pattern=r"^\d{2}:\d{2}$")
    stayLocation: Optional[LocationPoint] = None
    foodPreferences: Optional[str] = Field(None, max_length=160)
    indoorOutdoorPreference: IndoorOutdoorPreference = "balanced"
    familyOrAdventure: StylePreference = "balanced"
    mustIncludePlaceIds: List[str] = Field(default_factory=list, max_length=10)
    excludePlaceIds: List[str] = Field(default_factory=list, max_length=20)
    intercityDepartureTime: Optional[str] = None
    intercityDurationSeconds: Optional[int] = Field(None, ge=0)

    @field_validator("returnDate")
    @classmethod
    def validate_dates(cls, v: date, info) -> date:
        dep = info.data.get("departureDate")
        if dep and v < dep:
            raise ValueError("Return date cannot be earlier than departure date.")
        if dep and (v - dep).days + 1 > 14:
            raise ValueError("Phase 5 supports itineraries up to 14 days.")
        return v


class ScheduledTravelLeg(BaseModel):
    fromPlaceId: Optional[str] = None
    fromName: str
    toPlaceId: str
    toName: str
    travelMode: str
    distanceMeters: Optional[int] = None
    distanceKilometers: Optional[float] = None
    durationSeconds: Optional[int] = None
    durationFormatted: Optional[str] = None
    status: Literal["available", "unavailable"] = "unavailable"
    note: Optional[str] = None


class ScheduledActivity(BaseModel):
    activityId: str
    placeId: str
    place: Place
    startTime: str
    endTime: str
    estimatedVisitDurationMinutes: int
    reasonForSelection: str
    priority: Literal["must_see", "recommended", "optional"] = "recommended"
    openingHoursStatus: Literal["verified_open", "unverified", "conflict_warning"] = "unverified"
    openingHoursNote: Optional[str] = None
    travelFromPrevious: Optional[ScheduledTravelLeg] = None


class ScheduledBreak(BaseModel):
    type: Literal["lunch", "dinner", "rest"]
    label: str
    startTime: str
    endTime: str
    durationMinutes: int


class ScheduledDay(BaseModel):
    dayNumber: int
    date: str
    weekday: str
    theme: str
    summary: str
    startTime: str
    endTime: str
    isArrivalDay: bool = False
    isDepartureDay: bool = False
    activities: List[ScheduledActivity] = []
    breaks: List[ScheduledBreak] = []
    dailyDistanceKilometers: Optional[float] = None
    warnings: List[str] = []


class ItineraryValidationReport(BaseModel):
    isFeasible: bool
    qualityScore: int = Field(..., ge=0, le=100)
    errors: List[str] = []
    warnings: List[str] = []
    correctionsApplied: List[str] = []


class GeneratedItinerary(BaseModel):
    itineraryId: str
    requestId: str
    destinationName: str
    originName: str
    departureDate: str
    returnDate: str
    durationDays: int
    travellers: int
    intercityTransport: UserTransportMode
    localTransport: LocalTransportMode
    budgetPreference: BudgetTier
    travelPace: TravelPace
    overviewSummary: str
    days: List[ScheduledDay] = []
    recommendations: List[str] = []
    warnings: List[str] = []
    validation: ItineraryValidationReport
    provider: str = "openai"
    generatedAt: str
    isConfirmedBooking: bool = False


class ItineraryReviseRequest(BaseModel):
    existingItinerary: GeneratedItinerary
    tripBrief: TripBriefRequest
    scope: Literal["full", "day", "activity_remove", "activity_replace", "preferences"] = "day"
    targetDayNumber: Optional[int] = Field(None, ge=1, le=14)
    removePlaceId: Optional[str] = None
    replacePlaceId: Optional[str] = None
    replacementPlaceId: Optional[str] = None
    instruction: Optional[str] = Field(None, max_length=300)


class ItineraryValidateRequest(BaseModel):
    itinerary: GeneratedItinerary
    tripBrief: TripBriefRequest
