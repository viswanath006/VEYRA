from typing import Dict, List
from app.schemas.discovery import CategoryDefinition, DiscoveryCategoryId


CATEGORY_DEFINITIONS: Dict[DiscoveryCategoryId, CategoryDefinition] = {
    "all": CategoryDefinition(
        id="all",
        label="All",
        description="Explore top attractions, landmarks, nature, food, and local experiences.",
        includedTypes=["tourist_attraction", "park", "museum", "restaurant", "shopping_mall"],
    ),
    "nature": CategoryDefinition(
        id="nature",
        label="Nature",
        description="Parks, botanical gardens, lakes, viewpoints, and natural landmarks.",
        includedTypes=["park", "national_park", "botanical_garden", "scenic_spot"],
    ),
    "adventure": CategoryDefinition(
        id="adventure",
        label="Adventure",
        description="Hiking areas, camping grounds, outdoor recreation, and adventure parks.",
        includedTypes=["hiking_area", "campground", "adventure_sports_center", "park"],
    ),
    "historical": CategoryDefinition(
        id="historical",
        label="Historical",
        description="Forts, museums, palaces, monuments, and heritage landmarks.",
        includedTypes=["historical_landmark", "historical_place", "museum", "monument", "cultural_landmark"],
    ),
    "beaches": CategoryDefinition(
        id="beaches",
        label="Beaches",
        description="Beaches, coastal stretches, and waterfront destinations.",
        includedTypes=["beach"],
    ),
    "food_and_culture": CategoryDefinition(
        id="food_and_culture",
        label="Food & Culture",
        description="Restaurants, cafes, bakeries, cultural centers, and local dining.",
        includedTypes=["restaurant", "cafe", "bakery", "cultural_center", "art_gallery"],
    ),
    "shopping": CategoryDefinition(
        id="shopping",
        label="Shopping",
        description="Markets, shopping malls, local bazaars, and artisan districts.",
        includedTypes=["shopping_mall", "market", "department_store", "gift_shop"],
    ),
}

CATEGORY_TEXT_HINTS: Dict[DiscoveryCategoryId, str] = {
    "all": "tourist attractions and local experiences",
    "nature": "waterfalls hills gardens lakes viewpoints nature",
    "adventure": "trekking hiking camping outdoor adventure",
    "historical": "forts palaces museums historical monuments heritage",
    "beaches": "beaches coastal waterfront",
    "food_and_culture": "restaurants cafes local food cultural attractions",
    "shopping": "markets shopping malls local bazaars",
}


def get_category_definition(category: DiscoveryCategoryId) -> CategoryDefinition:
    return CATEGORY_DEFINITIONS.get(category, CATEGORY_DEFINITIONS["all"])


def list_all_categories() -> List[CategoryDefinition]:
    return list(CATEGORY_DEFINITIONS.values())
