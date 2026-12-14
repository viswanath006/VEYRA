from typing import Any, Dict, List, Literal
from pydantic import BaseModel, Field


class AIProposedActivity(BaseModel):
    place_id: str = Field(..., min_length=1)
    preferred_time_window: Literal["morning", "midday", "afternoon", "evening"]
    estimated_visit_duration_minutes: int = Field(..., ge=20, le=360)
    reason_for_selection: str = Field(..., min_length=3, max_length=300)
    priority: Literal["must_see", "recommended", "optional"] = "recommended"


class AIProposedBreak(BaseModel):
    type: Literal["lunch", "dinner", "rest"]
    preferred_time_window: str = Field(..., min_length=2, max_length=60)


class AIProposedDay(BaseModel):
    day_number: int = Field(..., ge=1, le=14)
    date: str = Field(..., pattern=r"^\d{4}-\d{2}-\d{2}$")
    theme: str = Field(..., min_length=2, max_length=120)
    summary: str = Field(..., min_length=5, max_length=400)
    activities: List[AIProposedActivity] = Field(default_factory=list)
    breaks: List[AIProposedBreak] = Field(default_factory=list)


class AITripSummary(BaseModel):
    destination: str
    duration_days: int = Field(..., ge=1, le=14)
    travel_style: str
    summary: str


class AIItineraryProposal(BaseModel):
    trip_summary: AITripSummary
    days: List[AIProposedDay] = Field(..., min_length=1)
    recommendations: List[str] = Field(default_factory=list)
    warnings: List[str] = Field(default_factory=list)


# Strict JSON Schema compatible with OpenAI Responses API Structured Outputs
ITINERARY_PROPOSAL_JSON_SCHEMA: Dict[str, Any] = {
    "type": "object",
    "additionalProperties": False,
    "required": ["trip_summary", "days", "recommendations", "warnings"],
    "properties": {
        "trip_summary": {
            "type": "object",
            "additionalProperties": False,
            "required": ["destination", "duration_days", "travel_style", "summary"],
            "properties": {
                "destination": {"type": "string"},
                "duration_days": {"type": "integer"},
                "travel_style": {"type": "string"},
                "summary": {"type": "string"},
            },
        },
        "days": {
            "type": "array",
            "items": {
                "type": "object",
                "additionalProperties": False,
                "required": [
                    "day_number",
                    "date",
                    "theme",
                    "summary",
                    "activities",
                    "breaks",
                ],
                "properties": {
                    "day_number": {"type": "integer"},
                    "date": {"type": "string"},
                    "theme": {"type": "string"},
                    "summary": {"type": "string"},
                    "activities": {
                        "type": "array",
                        "items": {
                            "type": "object",
                            "additionalProperties": False,
                            "required": [
                                "place_id",
                                "preferred_time_window",
                                "estimated_visit_duration_minutes",
                                "reason_for_selection",
                                "priority",
                            ],
                            "properties": {
                                "place_id": {"type": "string"},
                                "preferred_time_window": {
                                    "type": "string",
                                    "enum": ["morning", "midday", "afternoon", "evening"],
                                },
                                "estimated_visit_duration_minutes": {"type": "integer"},
                                "reason_for_selection": {"type": "string"},
                                "priority": {
                                    "type": "string",
                                    "enum": ["must_see", "recommended", "optional"],
                                },
                            },
                        },
                    },
                    "breaks": {
                        "type": "array",
                        "items": {
                            "type": "object",
                            "additionalProperties": False,
                            "required": ["type", "preferred_time_window"],
                            "properties": {
                                "type": {
                                    "type": "string",
                                    "enum": ["lunch", "dinner", "rest"],
                                },
                                "preferred_time_window": {"type": "string"},
                            },
                        },
                    },
                },
            },
        },
        "recommendations": {
            "type": "array",
            "items": {"type": "string"},
        },
        "warnings": {
            "type": "array",
            "items": {"type": "string"},
        },
    },
}
