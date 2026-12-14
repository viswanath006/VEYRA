from typing import List, Optional
from app.schemas.discovery import (
    CategoryDefinition,
    DiscoveryCategoryId,
    DiscoverySearchResponse,
    Place,
)
from app.services.discovery.category_mapping import (
    CATEGORY_TEXT_HINTS,
    get_category_definition,
    list_all_categories,
)
from app.services.discovery.discovery_provider import DiscoveryProvider
from app.services.discovery.place_normalizer import normalize_place
from app.services.maps.base_provider import MapsValidationError

MIN_RADIUS_METERS = 500
MAX_RADIUS_METERS = 50000


class DiscoveryService:
    """High-level destination discovery orchestrator."""

    def __init__(self, provider: DiscoveryProvider):
        self.provider = provider

    def get_categories(self) -> List[CategoryDefinition]:
        return list_all_categories()

    def _deduplicate_places(
        self,
        raw_places: list,
        fallback_category: DiscoveryCategoryId,
    ) -> List[Place]:
        seen_ids: set[str] = set()
        normalized: List[Place] = []

        for raw in raw_places:
            place = normalize_place(
                raw,
                provider_name=self.provider.provider_name,
                fallback_category=fallback_category,
            )
            if place is None:
                continue
            if place.placeId in seen_ids:
                continue
            seen_ids.add(place.placeId)
            normalized.append(place)

        return normalized

    async def search(
        self,
        category: DiscoveryCategoryId = "all",
        query: Optional[str] = None,
        destination_name: Optional[str] = None,
        latitude: Optional[float] = None,
        longitude: Optional[float] = None,
        radius_meters: int = 15000,
        page_token: Optional[str] = None,
    ) -> DiscoverySearchResponse:
        clamped_radius = max(MIN_RADIUS_METERS, min(MAX_RADIUS_METERS, radius_meters))
        cat_def = get_category_definition(category)
        cleaned_query = query.strip() if query else ""

        has_coords = latitude is not None and longitude is not None

        # Use Nearby Search when coordinates are provided, no free-text query, and no pagination token
        if has_coords and not cleaned_query and not page_token:
            raw_resp = await self.provider.search_nearby_raw(
                latitude=float(latitude),
                longitude=float(longitude),
                radius_meters=clamped_radius,
                included_types=cat_def.includedTypes,
                max_result_count=20,
            )
            places = self._deduplicate_places(
                raw_resp.get("places") or [], fallback_category=category
            )
            local_finds = self._extract_local_finds(places)
            return DiscoverySearchResponse(
                places=places,
                localFinds=local_finds,
                nextPageToken=None,
                appliedCategory=category,
                searchMethod="nearby",
            )

        # Otherwise build a clean Text Search query
        if cleaned_query:
            text_query = (
                f"{cleaned_query} in {destination_name}"
                if destination_name and destination_name.lower() not in cleaned_query.lower()
                else cleaned_query
            )
        elif destination_name:
            hint = CATEGORY_TEXT_HINTS.get(category, "tourist attractions")
            text_query = f"{hint} in {destination_name}"
        else:
            raise MapsValidationError(
                "Please select a destination or enter a search query."
            )

        raw_resp = await self.provider.search_text_raw(
            text_query=text_query,
            latitude=latitude,
            longitude=longitude,
            radius_meters=clamped_radius if has_coords else None,
            page_token=page_token,
            page_size=20,
        )
        places = self._deduplicate_places(
            raw_resp.get("places") or [], fallback_category=category
        )
        local_finds = self._extract_local_finds(places)

        return DiscoverySearchResponse(
            places=places,
            localFinds=local_finds,
            nextPageToken=raw_resp.get("nextPageToken"),
            appliedCategory=category,
            searchMethod="text",
        )

    def _extract_local_finds(self, places: List[Place]) -> List[Place]:
        """
        Surface lesser-surfaced / specialized local categories (e.g. parks, cafes, markets,
        cultural spots) from the later portion of results without claiming 'hidden gem' solely
        due to low review counts.
        """
        if len(places) <= 3:
            return []
        local_types = {
            "market",
            "cafe",
            "bakery",
            "park",
            "botanical_garden",
            "art_gallery",
            "cultural_center",
            "hiking_area",
            "scenic_spot",
        }
        candidates = [
            p
            for p in places[3:]
            if p.primaryType in local_types or any(t in local_types for t in p.types)
        ]
        if not candidates:
            candidates = places[3:6]
        return candidates[:3]

    async def get_place_details(self, place_id: str) -> Place:
        cleaned = place_id.strip()
        if not cleaned:
            raise MapsValidationError("Place identifier is required.")
        raw = await self.provider.get_place_details_raw(cleaned)
        place = normalize_place(
            raw,
            provider_name=self.provider.provider_name,
            fallback_category="all",
            max_photos=8,
        )
        if place is None:
            raise MapsValidationError("Place details could not be parsed.")
        return place
