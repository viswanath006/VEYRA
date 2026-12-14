from datetime import date
from decimal import Decimal
from typing import Any, Dict, List, Literal, Optional
from pydantic import BaseModel, Field, field_validator
from app.schemas.discovery import Place
from app.schemas.itinerary import GeneratedItinerary, TripBriefRequest

TripStatus = Literal["draft", "planned", "ongoing", "completed", "archived"]
NoteType = Literal["general", "restaurant", "accommodation", "transport", "reminder", "observation"]
AttachmentType = Literal["ticket", "reservation", "itinerary_doc", "document"]


class TripCreateRequest(BaseModel):
    title: str = Field(..., min_length=1, max_length=140)
    description: Optional[str] = Field(None, max_length=500)
    origin_place_id: Optional[str] = None
    destination_place_id: str = Field(..., min_length=1)
    departure_date: date
    return_date: date
    destination_timezone: str = "UTC"
    traveller_count: int = Field(2, ge=1, le=20)
    intercity_transport: str = "train"
    local_transport: str = "mixed"
    budget_preference: str = "Moderate"
    budget_target: Optional[Decimal] = Field(None, ge=0)
    budget_currency: str = Field("INR", min_length=3, max_length=3)
    travel_pace: str = "balanced"
    travel_interests: List[str] = Field(default_factory=list)
    trip_preferences: Dict[str, Any] = Field(default_factory=dict)

    @field_validator("return_date")
    @classmethod
    def check_dates(cls, v: date, info) -> date:
        dep = info.data.get("departure_date")
        if dep and v < dep:
            raise ValueError("Return date cannot precede departure date.")
        return v


class TripUpdateRequest(BaseModel):
    title: Optional[str] = Field(None, min_length=1, max_length=140)
    description: Optional[str] = Field(None, max_length=500)
    departure_date: Optional[date] = None
    return_date: Optional[date] = None
    traveller_count: Optional[int] = Field(None, ge=1, le=20)
    intercity_transport: Optional[str] = None
    local_transport: Optional[str] = None
    budget_preference: Optional[str] = None
    budget_target: Optional[Decimal] = Field(None, ge=0)
    budget_currency: Optional[str] = Field(None, min_length=3, max_length=3)
    travel_pace: Optional[str] = None
    travel_interests: Optional[List[str]] = None
    trip_preferences: Optional[Dict[str, Any]] = None


class TripSaveItineraryRequest(BaseModel):
    trip_id: Optional[str] = None
    title: Optional[str] = Field(None, max_length=140)
    trip_brief: TripBriefRequest
    itinerary: GeneratedItinerary
    version_label: Optional[str] = Field("Saved Itinerary", max_length=80)
    change_summary: Optional[str] = Field("Saved validated itinerary", max_length=300)
    idempotency_key: Optional[str] = Field(None, max_length=128)


class TripSummary(BaseModel):
    id: str
    title: str
    description: Optional[str] = None
    origin_place_id: Optional[str] = None
    destination_place_id: str
    destination_display_name: Optional[str] = None
    departure_date: str
    return_date: str
    duration_days: int
    destination_timezone: str
    traveller_count: int
    intercity_transport: str
    local_transport: str
    budget_preference: str
    budget_target: Optional[Decimal] = None
    budget_currency: str
    travel_pace: str
    travel_interests: List[str] = []
    status: TripStatus
    itinerary_version: int
    created_at: str
    updated_at: str
    archived_at: Optional[str] = None


class HydratedTripActivity(BaseModel):
    id: str
    place_id: Optional[str] = None
    activity_type: str
    user_title: Optional[str] = None
    user_notes: str = ""
    preferred_time_window: Optional[str] = None
    user_selected_time_start: Optional[str] = None
    user_selected_time_end: Optional[str] = None
    display_order: int
    is_user_added: bool = False
    place: Optional[Place] = None
    provider_status: Literal["resolved", "unavailable", "custom"] = "resolved"


class HydratedTripDay(BaseModel):
    id: str
    day_number: int
    trip_date: str
    title: str
    theme: str
    user_notes: str = ""
    activities: List[HydratedTripActivity] = []


class TripVersionRecord(BaseModel):
    id: str
    trip_id: str
    version_number: int
    version_label: str
    change_summary: str
    user_action: str
    created_at: str


class TripExpenseCreate(BaseModel):
    title: str = Field(..., min_length=1, max_length=120)
    category: str = Field(..., min_length=1, max_length=60)
    amount: Decimal = Field(..., ge=0)
    currency: str = Field("INR", min_length=3, max_length=3)
    expense_date: date
    payer_label: str = Field("Me", min_length=1, max_length=80)
    notes: str = Field("", max_length=300)


class TripExpenseUpdate(BaseModel):
    title: Optional[str] = Field(None, min_length=1, max_length=120)
    category: Optional[str] = None
    amount: Optional[Decimal] = Field(None, ge=0)
    expense_date: Optional[date] = None
    payer_label: Optional[str] = None
    notes: Optional[str] = None


class TripExpenseRecord(BaseModel):
    id: str
    trip_id: str
    title: str
    category: str
    amount: Decimal
    currency: str
    expense_date: str
    payer_label: str
    notes: str
    source_type: str
    created_at: str
    updated_at: str


class TripPackingCreate(BaseModel):
    category: str = Field("Travel Essentials", min_length=1, max_length=60)
    item_name: str = Field(..., min_length=1, max_length=140)
    is_custom: bool = True


class TripPackingUpdate(BaseModel):
    is_packed: Optional[bool] = None
    item_name: Optional[str] = Field(None, min_length=1, max_length=140)


class TripPackingItemRecord(BaseModel):
    id: str
    trip_id: str
    category: str
    item_name: str
    is_packed: bool
    is_custom: bool
    display_order: int


class TripNoteCreate(BaseModel):
    title: str = Field(..., min_length=1, max_length=140)
    content: str = Field("", max_length=4000)
    note_type: NoteType = "general"


class TripNoteUpdate(BaseModel):
    title: Optional[str] = Field(None, min_length=1, max_length=140)
    content: Optional[str] = Field(None, max_length=4000)
    note_type: Optional[NoteType] = None


class TripNoteRecord(BaseModel):
    id: str
    trip_id: str
    title: str
    content: str
    note_type: str
    created_at: str
    updated_at: str


class TripAttachmentRecord(BaseModel):
    id: str
    trip_id: str
    file_name: str
    content_type: str
    file_size_bytes: int
    attachment_type: str
    created_at: str


class ShareLinkCreateRequest(BaseModel):
    include_itinerary: bool = True
    include_budget: bool = False
    include_notes: bool = False
    expires_in_hours: Optional[int] = Field(72, ge=1, le=720)


class ShareLinkRecord(BaseModel):
    id: str
    trip_id: str
    include_itinerary: bool
    include_budget: bool
    include_notes: bool
    expires_at: Optional[str] = None
    revoked_at: Optional[str] = None
    created_at: str


class ShareLinkCreateResponse(BaseModel):
    share: ShareLinkRecord
    share_token: str  # Returned once to owner; never stored in plaintext


class SharedTripPublicResponse(BaseModel):
    title: str
    description: Optional[str] = None
    departure_date: str
    return_date: str
    duration_days: int
    traveller_count: int
    intercity_transport: str
    local_transport: str
    destination_display_name: Optional[str] = None
    days: List[HydratedTripDay] = []
    budget_currency: Optional[str] = None
    budget_target: Optional[Decimal] = None
    notes: List[TripNoteRecord] = []


class HydratedTripResponse(BaseModel):
    trip: TripSummary
    destination_place: Optional[Place] = None
    days: List[HydratedTripDay] = []
    versions: List[TripVersionRecord] = []
    expenses: List[TripExpenseRecord] = []
    packing_items: List[TripPackingItemRecord] = []
    notes: List[TripNoteRecord] = []
    attachments: List[TripAttachmentRecord] = []
