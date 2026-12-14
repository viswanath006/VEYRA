from typing import Any, Dict, List, Literal, Optional
from pydantic import BaseModel, Field

ALLOWED_TOOL_NAMES = {
    "get_active_itinerary",
    "search_places",
    "get_place_details",
    "calculate_route",
    "find_nearby_places",
    "get_activity_details",
    "propose_itinerary_revision",
    "get_budget_summary",
    "compare_budget_options",
    "get_weather_forecast",
    "get_weather_alerts",
    "get_packing_recommendations",
    "calculate_group_expense_split",
}


# Pydantic argument validators for each allowlisted tool
class GetActiveItineraryArgs(BaseModel):
    include_warnings: bool = True


class SearchPlacesArgs(BaseModel):
    destination: str = Field(..., min_length=2, max_length=120)
    query: Optional[str] = Field(None, max_length=120)
    category: Literal[
        "all", "nature", "adventure", "historical", "beaches", "food_and_culture", "shopping"
    ] = "all"
    latitude: Optional[float] = Field(None, ge=-90.0, le=90.0)
    longitude: Optional[float] = Field(None, ge=-180.0, le=180.0)
    radius_meters: int = Field(15000, ge=500, le=50000)


class GetPlaceDetailsArgs(BaseModel):
    place_id: str = Field(..., min_length=2, max_length=256)


class CalculateRouteArgs(BaseModel):
    origin_lat: float = Field(..., ge=-90.0, le=90.0)
    origin_lng: float = Field(..., ge=-180.0, le=180.0)
    destination_lat: float = Field(..., ge=-90.0, le=90.0)
    destination_lng: float = Field(..., ge=-180.0, le=180.0)
    mode: Literal["car", "bus", "train"] = "car"


class FindNearbyPlacesArgs(BaseModel):
    reference_place_id: str = Field(..., min_length=2, max_length=256)
    category: Literal[
        "all", "nature", "adventure", "historical", "beaches", "food_and_culture", "shopping"
    ] = "all"
    radius_meters: int = Field(5000, ge=500, le=25000)


class GetActivityDetailsArgs(BaseModel):
    day_number: int = Field(..., ge=1, le=14)
    activity_index_or_name: str = Field(..., min_length=1, max_length=120)


class ProposeItineraryRevisionArgs(BaseModel):
    revision_type: Literal["full", "day", "activity_remove", "activity_replace", "preferences"]
    affected_day: Optional[int] = Field(None, ge=1, le=14)
    remove_place_id: Optional[str] = None
    replace_place_id: Optional[str] = None
    replacement_place_id: Optional[str] = None
    new_travel_pace: Optional[Literal["relaxed", "balanced", "packed"]] = None
    instruction: str = Field(..., min_length=3, max_length=300)


class GetBudgetSummaryArgs(BaseModel):
    currency: str = Field("INR", min_length=3, max_length=3)
    target_budget: Optional[float] = Field(None, ge=0)
    travellers: int = Field(2, ge=1, le=20)
    duration_days: int = Field(3, ge=1, le=30)
    intercity_fare_total: Optional[float] = Field(None, ge=0)
    accommodation_nightly: Optional[float] = Field(None, ge=0)
    daily_food_per_person: Optional[float] = Field(None, ge=0)


class GetWeatherArgs(BaseModel):
    latitude: float = Field(..., ge=-90.0, le=90.0)
    longitude: float = Field(..., ge=-180.0, le=180.0)


class GetPackingArgs(BaseModel):
    duration_days: int = Field(3, ge=1, le=30)
    transport_mode: str = "train"
    interests: List[str] = Field(default_factory=list)


class CalculateSplitArgs(BaseModel):
    total_amount: float = Field(..., gt=0)
    currency: str = Field("INR", min_length=3, max_length=3)
    participant_names: List[str] = Field(..., min_length=2, max_length=20)


# Strict OpenAI Responses API function tool definitions
ASSISTANT_TOOL_DEFINITIONS: List[Dict[str, Any]] = [
    {
        "type": "function",
        "name": "get_active_itinerary",
        "description": "Retrieve the user's current validated trip and day-wise itinerary summary.",
        "strict": True,
        "parameters": {
            "type": "object",
            "additionalProperties": False,
            "required": ["include_warnings"],
            "properties": {
                "include_warnings": {"type": "boolean"},
            },
        },
    },
    {
        "type": "function",
        "name": "search_places",
        "description": "Search real-world attractions, restaurants, nature, or historical places using Phase 4 Discovery.",
        "strict": True,
        "parameters": {
            "type": "object",
            "additionalProperties": False,
            "required": ["destination", "query", "category", "radius_meters"],
            "properties": {
                "destination": {"type": "string"},
                "query": {"type": ["string", "null"]},
                "category": {
                    "type": "string",
                    "enum": ["all", "nature", "adventure", "historical", "beaches", "food_and_culture", "shopping"],
                },
                "radius_meters": {"type": "integer"},
            },
        },
    },
    {
        "type": "function",
        "name": "get_place_details",
        "description": "Retrieve fresh place details, rating, and opening hours by Google Place ID.",
        "strict": True,
        "parameters": {
            "type": "object",
            "additionalProperties": False,
            "required": ["place_id"],
            "properties": {
                "place_id": {"type": "string"},
            },
        },
    },
    {
        "type": "function",
        "name": "calculate_route",
        "description": "Calculate real distance and estimated duration between two coordinate points.",
        "strict": True,
        "parameters": {
            "type": "object",
            "additionalProperties": False,
            "required": ["origin_lat", "origin_lng", "destination_lat", "destination_lng", "mode"],
            "properties": {
                "origin_lat": {"type": "number"},
                "origin_lng": {"type": "number"},
                "destination_lat": {"type": "number"},
                "destination_lng": {"type": "number"},
                "mode": {"type": "string", "enum": ["car", "bus", "train"]},
            },
        },
    },
    {
        "type": "function",
        "name": "find_nearby_places",
        "description": "Find places near an existing itinerary attraction by its Place ID.",
        "strict": True,
        "parameters": {
            "type": "object",
            "additionalProperties": False,
            "required": ["reference_place_id", "category", "radius_meters"],
            "properties": {
                "reference_place_id": {"type": "string"},
                "category": {
                    "type": "string",
                    "enum": ["all", "nature", "adventure", "historical", "beaches", "food_and_culture", "shopping"],
                },
                "radius_meters": {"type": "integer"},
            },
        },
    },
    {
        "type": "function",
        "name": "get_activity_details",
        "description": "Retrieve details for a specific scheduled activity in the active itinerary.",
        "strict": True,
        "parameters": {
            "type": "object",
            "additionalProperties": False,
            "required": ["day_number", "activity_index_or_name"],
            "properties": {
                "day_number": {"type": "integer"},
                "activity_index_or_name": {"type": "string"},
            },
        },
    },
    {
        "type": "function",
        "name": "propose_itinerary_revision",
        "description": "Create a previewable itinerary modification proposal for user approval. Never modifies the itinerary directly.",
        "strict": True,
        "parameters": {
            "type": "object",
            "additionalProperties": False,
            "required": [
                "revision_type",
                "affected_day",
                "remove_place_id",
                "replace_place_id",
                "replacement_place_id",
                "new_travel_pace",
                "instruction",
            ],
            "properties": {
                "revision_type": {
                    "type": "string",
                    "enum": ["full", "day", "activity_remove", "activity_replace", "preferences"],
                },
                "affected_day": {"type": ["integer", "null"]},
                "remove_place_id": {"type": ["string", "null"]},
                "replace_place_id": {"type": ["string", "null"]},
                "replacement_place_id": {"type": ["string", "null"]},
                "new_travel_pace": {"type": ["string", "null"], "enum": ["relaxed", "balanced", "packed", None]},
                "instruction": {"type": "string"},
            },
        },
    },
    {
        "type": "function",
        "name": "get_budget_summary",
        "description": "Calculate a deterministic trip budget breakdown with source trust labels.",
        "strict": True,
        "parameters": {
            "type": "object",
            "additionalProperties": False,
            "required": ["currency", "target_budget", "travellers", "duration_days", "intercity_fare_total", "accommodation_nightly", "daily_food_per_person"],
            "properties": {
                "currency": {"type": "string"},
                "target_budget": {"type": ["number", "null"]},
                "travellers": {"type": "integer"},
                "duration_days": {"type": "integer"},
                "intercity_fare_total": {"type": ["number", "null"]},
                "accommodation_nightly": {"type": ["number", "null"]},
                "daily_food_per_person": {"type": ["number", "null"]},
            },
        },
    },
    {
        "type": "function",
        "name": "compare_budget_options",
        "description": "Analyze a trip budget and return deterministic optimization recommendations.",
        "strict": True,
        "parameters": {
            "type": "object",
            "additionalProperties": False,
            "required": ["currency", "target_budget", "travellers", "duration_days", "intercity_fare_total", "accommodation_nightly", "daily_food_per_person"],
            "properties": {
                "currency": {"type": "string"},
                "target_budget": {"type": ["number", "null"]},
                "travellers": {"type": "integer"},
                "duration_days": {"type": "integer"},
                "intercity_fare_total": {"type": ["number", "null"]},
                "accommodation_nightly": {"type": ["number", "null"]},
                "daily_food_per_person": {"type": ["number", "null"]},
            },
        },
    },
    {
        "type": "function",
        "name": "get_weather_forecast",
        "description": "Retrieve verified destination weather forecast and itinerary day insights.",
        "strict": True,
        "parameters": {
            "type": "object",
            "additionalProperties": False,
            "required": ["latitude", "longitude"],
            "properties": {
                "latitude": {"type": "number"},
                "longitude": {"type": "number"},
            },
        },
    },
    {
        "type": "function",
        "name": "get_weather_alerts",
        "description": "Retrieve official weather alerts for a destination coordinate.",
        "strict": True,
        "parameters": {
            "type": "object",
            "additionalProperties": False,
            "required": ["latitude", "longitude"],
            "properties": {
                "latitude": {"type": "number"},
                "longitude": {"type": "number"},
            },
        },
    },
    {
        "type": "function",
        "name": "get_packing_recommendations",
        "description": "Generate categorized packing recommendations for the trip.",
        "strict": True,
        "parameters": {
            "type": "object",
            "additionalProperties": False,
            "required": ["duration_days", "transport_mode", "interests"],
            "properties": {
                "duration_days": {"type": "integer"},
                "transport_mode": {"type": "string"},
                "interests": {"type": "array", "items": {"type": "string"}},
            },
        },
    },
    {
        "type": "function",
        "name": "calculate_group_expense_split",
        "description": "Calculate an equal group expense split across travellers.",
        "strict": True,
        "parameters": {
            "type": "object",
            "additionalProperties": False,
            "required": ["total_amount", "currency", "participant_names"],
            "properties": {
                "total_amount": {"type": "number"},
                "currency": {"type": "string"},
                "participant_names": {"type": "array", "items": {"type": "string"}},
            },
        },
    },
]
