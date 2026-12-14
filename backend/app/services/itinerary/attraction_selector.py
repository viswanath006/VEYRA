from typing import List
from app.schemas.discovery import Place
from app.schemas.itinerary import TravelPace, TripBriefRequest
from app.services.itinerary.trip_context_builder import INTEREST_TO_CATEGORY

PACE_DAILY_CAPACITY = {
    "relaxed": 3,
    "balanced": 4,
    "packed": 5,
}


def get_daily_capacity(pace: TravelPace) -> int:
    return PACE_DAILY_CAPACITY.get(pace, 4)


class AttractionSelector:
    """Scores and bounds verified Phase 4 places based on user preferences."""

    def select_candidates(
        self,
        places: List[Place],
        trip_brief: TripBriefRequest,
        duration_days: int,
    ) -> List[Place]:
        if not places:
            return []

        must_include = set(trip_brief.mustIncludePlaceIds)
        excluded = set(trip_brief.excludePlaceIds)
        preferred_cats = {
            INTEREST_TO_CATEGORY.get(i.strip().lower(), "all")
            for i in trip_brief.interests
        }

        scored: list[tuple[float, Place]] = []
        for p in places:
            if p.placeId in excluded:
                continue

            score = 0.0
            if p.placeId in must_include:
                score += 100.0

            cat_norm = (p.veyraCategory or "").lower().replace(" & ", "_and_")
            if cat_norm in preferred_cats:
                score += 40.0

            # Rating is optional — boost when present, never penalize when absent
            if p.rating is not None:
                score += p.rating * 5.0

            if p.regularOpeningHours or p.currentOpeningHours:
                score += 10.0

            if p.photos:
                score += 5.0

            scored.append((score, p))

        scored.sort(key=lambda item: item[0], reverse=True)

        daily_cap = get_daily_capacity(trip_brief.travelPace)
        max_candidates = min(len(scored), max(12, duration_days * daily_cap + 6))
        return [item[1] for item in scored[:max_candidates]]
