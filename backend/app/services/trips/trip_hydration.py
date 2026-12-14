from typing import Any, Dict, List, Optional
from app.schemas.discovery import Place
from app.schemas.trips import HydratedTripActivity, HydratedTripDay
from app.services.discovery.discovery_service import DiscoveryService


class TripHydrationService:
    """
    Rehydrates saved trip place_ids with fresh Phase 4 Google Places details at read time.
    Preserves saved trips gracefully if provider data is unavailable.
    """

    def __init__(self, discovery_service: DiscoveryService):
        self.discovery_service = discovery_service

    async def resolve_place_safely(self, place_id: Optional[str]) -> Optional[Place]:
        if not place_id:
            return None
        try:
            return await self.discovery_service.get_place_details(place_id)
        except Exception:
            return None

    async def hydrate_days(self, raw_days: List[Dict[str, Any]]) -> List[HydratedTripDay]:
        # Collect unique place_ids to avoid duplicate provider requests
        unique_ids: set[str] = set()
        for d in raw_days:
            for a in d.get("activities") or []:
                if a.get("place_id"):
                    unique_ids.add(a["place_id"])

        resolved_map: Dict[str, Optional[Place]] = {}
        for pid in unique_ids:
            resolved_map[pid] = await self.resolve_place_safely(pid)

        hydrated_days: List[HydratedTripDay] = []
        for d in raw_days:
            hydrated_acts: List[HydratedTripActivity] = []
            for a in d.get("activities") or []:
                pid = a.get("place_id")
                place_obj = resolved_map.get(pid) if pid else None
                if not pid:
                    p_status = "custom"
                elif place_obj is not None:
                    p_status = "resolved"
                else:
                    p_status = "unavailable"

                hydrated_acts.append(
                    HydratedTripActivity(
                        id=a["id"],
                        place_id=pid,
                        activity_type=a.get("activity_type", "sightseeing"),
                        user_title=a.get("user_title"),
                        user_notes=a.get("user_notes", ""),
                        preferred_time_window=a.get("preferred_time_window"),
                        user_selected_time_start=str(a["user_selected_time_start"])[:5]
                        if a.get("user_selected_time_start")
                        else None,
                        user_selected_time_end=str(a["user_selected_time_end"])[:5]
                        if a.get("user_selected_time_end")
                        else None,
                        display_order=a.get("display_order", 0),
                        is_user_added=bool(a.get("is_user_added", False)),
                        place=place_obj,
                        provider_status=p_status,  # type: ignore[arg-type]
                    )
                )

            hydrated_days.append(
                HydratedTripDay(
                    id=d["id"],
                    day_number=d["day_number"],
                    trip_date=str(d["trip_date"]),
                    title=d.get("title", ""),
                    theme=d.get("theme", ""),
                    user_notes=d.get("user_notes", ""),
                    activities=hydrated_acts,
                )
            )

        return hydrated_days
