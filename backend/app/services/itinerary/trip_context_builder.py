from datetime import timedelta
from typing import Dict, List
from app.schemas.discovery import DiscoveryCategoryId, Place
from app.schemas.itinerary import TripBriefRequest
from app.services.discovery.discovery_service import DiscoveryService

INTEREST_TO_CATEGORY: Dict[str, DiscoveryCategoryId] = {
    "nature": "nature",
    "adventure": "adventure",
    "historical places": "historical",
    "historical": "historical",
    "food": "food_and_culture",
    "food & culture": "food_and_culture",
    "shopping": "shopping",
    "beaches": "beaches",
    "photography": "nature",
    "relaxation": "nature",
}


class TripContextBuilder:
    """Combines TripBriefRequest with Phase 4 discovery places and Phase 3 constraints."""

    def __init__(self, discovery_service: DiscoveryService):
        self.discovery_service = discovery_service

    def compute_day_dates(self, trip_brief: TripBriefRequest) -> List[str]:
        total_days = (trip_brief.returnDate - trip_brief.departureDate).days + 1
        return [
            (trip_brief.departureDate + timedelta(days=i)).isoformat()
            for i in range(total_days)
        ]

    def map_interests_to_categories(
        self, interests: List[str]
    ) -> List[DiscoveryCategoryId]:
        categories: List[DiscoveryCategoryId] = []
        for item in interests:
            mapped = INTEREST_TO_CATEGORY.get(item.strip().lower(), "all")
            if mapped not in categories:
                categories.append(mapped)
        if not categories:
            categories.append("all")
        return categories[:3]

    async def gather_candidate_places(
        self, trip_brief: TripBriefRequest
    ) -> List[Place]:
        categories = self.map_interests_to_categories(trip_brief.interests)
        excluded = set(trip_brief.excludePlaceIds)
        seen: Dict[str, Place] = {}

        # 1. Fetch must-include places explicitly by ID
        for pid in trip_brief.mustIncludePlaceIds:
            if pid in excluded or pid in seen:
                continue
            try:
                place = await self.discovery_service.get_place_details(pid)
                seen[place.placeId] = place
            except Exception:
                continue

        # 2. Fetch real places for matched categories around destination
        dest = trip_brief.destination
        for cat in categories:
            try:
                res = await self.discovery_service.search(
                    category=cat,
                    destination_name=dest.name or dest.formattedAddress,
                    latitude=dest.latitude,
                    longitude=dest.longitude,
                    radius_meters=20000,
                )
                for p in res.places:
                    if p.placeId not in excluded and p.placeId not in seen:
                        seen[p.placeId] = p
            except Exception:
                continue

        return list(seen.values())
