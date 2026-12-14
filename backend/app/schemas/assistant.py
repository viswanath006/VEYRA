from typing import Any, Dict, List, Literal, Optional
from pydantic import BaseModel, Field
from app.schemas.itinerary import GeneratedItinerary, TripBriefRequest

AssistantIntent = Literal[
    "general_travel_question",
    "itinerary_question",
    "destination_recommendation",
    "itinerary_modification",
    "schedule_optimization",
    "trip_duration_modification",
    "route_question",
    "budget_question",
    "unsupported_or_unverifiable",
]

ProposalStatus = Literal["pending", "applied", "discarded", "expired", "rejected"]


class ConversationCreateRequest(BaseModel):
    title: Optional[str] = Field("New Travel Conversation", min_length=1, max_length=120)


class ConversationRecord(BaseModel):
    id: str
    user_id: str
    title: str
    created_at: str
    updated_at: str


class AssistantSource(BaseModel):
    sourceType: Literal["place", "route", "itinerary"]
    placeId: Optional[str] = None
    routeReference: Optional[str] = None
    title: str
    detail: Optional[str] = None
    retrievedAt: str


class AssistantPlaceRecommendation(BaseModel):
    placeId: str
    name: str
    category: Optional[str] = None
    formattedAddress: Optional[str] = None
    rating: Optional[float] = None
    reason: Optional[str] = None


class ProposalChangeItem(BaseModel):
    dayNumber: int
    timeSlot: Optional[str] = None
    currentLabel: Optional[str] = None
    suggestedLabel: str
    reason: str


class AssistantProposalSummary(BaseModel):
    proposalId: str
    proposalType: str
    status: ProposalStatus
    itineraryVersionHash: str
    expiresAt: str
    summary: str
    changes: List[ProposalChangeItem] = []
    warnings: List[str] = []
    travelTimeDifferenceNote: Optional[str] = None


class AssistantMessageRecord(BaseModel):
    id: str
    conversation_id: str
    role: Literal["user", "assistant"]
    content: str
    message_status: Literal["completed", "error", "cancelled"] = "completed"
    metadata: Dict[str, Any] = Field(default_factory=dict)
    created_at: str


class SendMessageRequest(BaseModel):
    content: str = Field(..., min_length=1, max_length=1500)
    activeItinerary: Optional[GeneratedItinerary] = None
    tripBrief: Optional[TripBriefRequest] = None


class ApplyProposalRequest(BaseModel):
    activeItinerary: GeneratedItinerary
    tripBrief: TripBriefRequest


class ApplyProposalResponse(BaseModel):
    proposal: AssistantProposalSummary
    updatedItinerary: GeneratedItinerary


class AssistantChatResponse(BaseModel):
    message_id: str
    conversation_id: str
    assistant_message: str
    intent: AssistantIntent = "general_travel_question"
    sources: List[AssistantSource] = []
    recommendations: List[AssistantPlaceRecommendation] = []
    proposal: Optional[AssistantProposalSummary] = None
    quick_replies: List[str] = []
    completed: bool = True
