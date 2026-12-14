from datetime import date, datetime, timezone
from decimal import Decimal
from typing import Any, Dict, List, Optional, Tuple
from app.schemas.trips import (
    HydratedTripResponse,
    TripAttachmentRecord,
    TripCreateRequest,
    TripExpenseRecord,
    TripNoteRecord,
    TripPackingItemRecord,
    TripSaveItineraryRequest,
    TripSummary,
    TripUpdateRequest,
    TripVersionRecord,
)
from app.services.trips.trip_access import verify_trip_owner
from app.services.trips.trip_hydration import TripHydrationService
from app.services.trips.trip_lifecycle import evaluate_trip_status
from app.services.trips.trip_repository import TripRepository
from app.services.trips.trip_validation import (
    validate_trip_currency,
    validate_trip_dates,
)
from app.services.trips.trip_versioning import TripVersioningService

_SAVE_IDEMPOTENCY: Dict[Tuple[str, str], str] = {}


class TripService:
    """Central trip management orchestrator."""

    def __init__(
        self,
        repo: TripRepository,
        hydration: TripHydrationService,
        versioning: TripVersioningService,
    ):
        self.repo = repo
        self.hydration = hydration
        self.versioning = versioning

    def _row_to_summary(
        self,
        row: Dict[str, Any],
        dest_name: Optional[str] = None,
        has_days: bool = True,
    ) -> TripSummary:
        dep_str = str(row["departure_date"])
        ret_str = str(row["return_date"])
        duration = (date.fromisoformat(ret_str) - date.fromisoformat(dep_str)).days + 1
        computed_status = evaluate_trip_status(
            current_status=row["status"],
            departure_date_str=dep_str,
            return_date_str=ret_str,
            destination_timezone=row.get("destination_timezone", "UTC"),
            has_itinerary_days=has_days,
        )
        return TripSummary(
            id=row["id"],
            title=row["title"],
            description=row.get("description"),
            origin_place_id=row.get("origin_place_id"),
            destination_place_id=row["destination_place_id"],
            destination_display_name=dest_name,
            departure_date=dep_str,
            return_date=ret_str,
            duration_days=duration,
            destination_timezone=row.get("destination_timezone", "UTC"),
            traveller_count=row["traveller_count"],
            intercity_transport=row["intercity_transport"],
            local_transport=row["local_transport"],
            budget_preference=row["budget_preference"],
            budget_target=Decimal(str(row["budget_target"]))
            if row.get("budget_target") is not None
            else None,
            budget_currency=row["budget_currency"],
            travel_pace=row["travel_pace"],
            travel_interests=row.get("travel_interests") or [],
            status=computed_status,
            itinerary_version=row.get("itinerary_version", 1),
            created_at=str(row["created_at"]),
            updated_at=str(row["updated_at"]),
            archived_at=str(row["archived_at"]) if row.get("archived_at") else None,
        )

    async def create_trip(
        self, db: Any, user_id: str, req: TripCreateRequest
    ) -> TripSummary:
        validate_trip_dates(req.departure_date, req.return_date)
        currency = validate_trip_currency(req.budget_currency)

        row = self.repo.insert_trip(
            db,
            {
                "user_id": user_id,
                "title": req.title.strip(),
                "description": req.description.strip() if req.description else None,
                "origin_place_id": req.origin_place_id,
                "destination_place_id": req.destination_place_id,
                "departure_date": req.departure_date.isoformat(),
                "return_date": req.return_date.isoformat(),
                "destination_timezone": req.destination_timezone,
                "traveller_count": req.traveller_count,
                "intercity_transport": req.intercity_transport,
                "local_transport": req.local_transport,
                "budget_preference": req.budget_preference,
                "budget_target": float(req.budget_target)
                if req.budget_target is not None
                else None,
                "budget_currency": currency,
                "travel_pace": req.travel_pace,
                "travel_interests": req.travel_interests,
                "trip_preferences": req.trip_preferences,
                "status": "draft",
                "itinerary_version": 1,
            },
        )
        self.versioning.record_version(
            db,
            trip_id=row["id"],
            user_id=user_id,
            next_version=1,
            version_label="Initial Trip Created",
            change_summary="Created trip brief.",
            user_action="create",
        )
        dest_place = await self.hydration.resolve_place_safely(
            row["destination_place_id"]
        )
        return self._row_to_summary(
            row, dest_name=dest_place.name if dest_place else None, has_days=False
        )

    async def list_trips(self, db: Any, user_id: str) -> List[TripSummary]:
        rows = self.repo.list_trips(db, user_id)
        unique_dests = {r["destination_place_id"] for r in rows if r.get("destination_place_id")}
        dest_names: Dict[str, Optional[str]] = {}
        for pid in unique_dests:
            p = await self.hydration.resolve_place_safely(pid)
            dest_names[pid] = p.name if p else None

        return [
            self._row_to_summary(
                r, dest_name=dest_names.get(r["destination_place_id"]), has_days=True
            )
            for r in rows
        ]

    async def get_hydrated_trip(
        self, db: Any, user_id: str, trip_id: str
    ) -> HydratedTripResponse:
        row = verify_trip_owner(db, user_id, trip_id)
        dest_place = await self.hydration.resolve_place_safely(
            row.get("destination_place_id")
        )
        raw_days = self.repo.get_days_with_activities(db, trip_id)
        hydrated_days = await self.hydration.hydrate_days(raw_days)

        versions = self.versioning.get_versions(db, trip_id)
        expenses = [
            TripExpenseRecord(**e) for e in self.repo.list_expenses(db, trip_id)
        ]
        packing = [
            TripPackingItemRecord(**p) for p in self.repo.list_packing(db, trip_id)
        ]
        notes = [TripNoteRecord(**n) for n in self.repo.list_notes(db, trip_id)]
        attachments = [
            TripAttachmentRecord(**a) for a in self.repo.list_attachments(db, trip_id)
        ]

        summary = self._row_to_summary(
            row,
            dest_name=dest_place.name if dest_place else None,
            has_days=len(hydrated_days) > 0,
        )

        return HydratedTripResponse(
            trip=summary,
            destination_place=dest_place,
            days=hydrated_days,
            versions=versions,
            expenses=expenses,
            packing_items=packing,
            notes=notes,
            attachments=attachments,
        )

    async def save_itinerary(
        self, db: Any, user_id: str, req: TripSaveItineraryRequest
    ) -> HydratedTripResponse:
        if req.idempotency_key:
            existing_id = _SAVE_IDEMPOTENCY.get((user_id, req.idempotency_key))
            if existing_id:
                return await self.get_hydrated_trip(db, user_id, existing_id)

        brief = req.trip_brief
        itin = req.itinerary
        validate_trip_dates(brief.departureDate, brief.returnDate)

        dest_place_id = brief.destination.placeId or itin.destinationName
        title = (req.title or f"{itin.destinationName} Journey").strip()

        if req.trip_id:
            existing = verify_trip_owner(db, user_id, req.trip_id)
            next_version = int(existing.get("itinerary_version", 1)) + 1
            trip_row = self.repo.update_trip(
                db,
                user_id,
                req.trip_id,
                {
                    "title": title,
                    "departure_date": brief.departureDate.isoformat(),
                    "return_date": brief.returnDate.isoformat(),
                    "traveller_count": brief.travellers,
                    "intercity_transport": brief.intercityTransport,
                    "local_transport": brief.localTransport,
                    "budget_preference": brief.budgetPreference,
                    "travel_pace": brief.travelPace,
                    "travel_interests": brief.interests,
                    "status": "planned"
                    if existing.get("status") != "archived"
                    else "archived",
                    "itinerary_version": next_version,
                },
            )
            trip_id = trip_row["id"]
        else:
            next_version = 1
            trip_row = self.repo.insert_trip(
                db,
                {
                    "user_id": user_id,
                    "title": title,
                    "origin_place_id": brief.origin.placeId,
                    "destination_place_id": dest_place_id,
                    "departure_date": brief.departureDate.isoformat(),
                    "return_date": brief.returnDate.isoformat(),
                    "traveller_count": brief.travellers,
                    "intercity_transport": brief.intercityTransport,
                    "local_transport": brief.localTransport,
                    "budget_preference": brief.budgetPreference,
                    "budget_currency": "INR",
                    "travel_pace": brief.travelPace,
                    "travel_interests": brief.interests,
                    "trip_preferences": {
                        "sightseeingStartTime": brief.sightseeingStartTime,
                        "sightseeingEndTime": brief.sightseeingEndTime,
                        "foodPreferences": brief.foodPreferences,
                    },
                    "status": "planned",
                    "itinerary_version": 1,
                },
            )
            trip_id = trip_row["id"]

        # Persist ONLY permitted Google place_id + user-confirmed schedule slots
        days_payload = []
        for day in itin.days:
            acts_payload = []
            for idx, act in enumerate(day.activities):
                acts_payload.append(
                    {
                        "place_id": act.placeId,
                        "activity_type": "sightseeing",
                        "user_notes": "",
                        "user_selected_time_start": act.startTime,
                        "user_selected_time_end": act.endTime,
                        "display_order": idx,
                        "is_user_added": False,
                    }
                )
            days_payload.append(
                {
                    "trip_id": trip_id,
                    "day_number": day.dayNumber,
                    "trip_date": day.date,
                    "title": f"Day {day.dayNumber}",
                    "theme": day.theme,
                    "user_notes": "",
                    "activities": acts_payload,
                }
            )

        self.repo.replace_days_and_activities(db, trip_id, days_payload)
        self.versioning.record_version(
            db,
            trip_id=trip_id,
            user_id=user_id,
            next_version=next_version,
            version_label=req.version_label or f"Version {next_version}",
            change_summary=req.change_summary or "Saved itinerary",
            user_action="save_itinerary",
        )

        if req.idempotency_key:
            _SAVE_IDEMPOTENCY[(user_id, req.idempotency_key)] = trip_id

        return await self.get_hydrated_trip(db, user_id, trip_id)

    async def update_trip(
        self, db: Any, user_id: str, trip_id: str, req: TripUpdateRequest
    ) -> TripSummary:
        existing = verify_trip_owner(db, user_id, trip_id)
        updates = req.model_dump(exclude_none=True)

        dep = req.departure_date or date.fromisoformat(str(existing["departure_date"]))
        ret = req.return_date or date.fromisoformat(str(existing["return_date"]))
        validate_trip_dates(dep, ret)

        if "budget_currency" in updates:
            updates["budget_currency"] = validate_trip_currency(updates["budget_currency"])
        if "departure_date" in updates:
            updates["departure_date"] = updates["departure_date"].isoformat()
        if "return_date" in updates:
            updates["return_date"] = updates["return_date"].isoformat()
        if "budget_target" in updates:
            updates["budget_target"] = float(updates["budget_target"])

        row = self.repo.update_trip(db, user_id, trip_id, updates)
        dest_place = await self.hydration.resolve_place_safely(
            row.get("destination_place_id")
        )
        return self._row_to_summary(row, dest_name=dest_place.name if dest_place else None)

    async def duplicate_trip(
        self, db: Any, user_id: str, trip_id: str
    ) -> TripSummary:
        orig = verify_trip_owner(db, user_id, trip_id)
        new_row = self.repo.insert_trip(
            db,
            {
                "user_id": user_id,
                "title": f"{orig['title']} (Copy)"[:140],
                "description": orig.get("description"),
                "origin_place_id": orig.get("origin_place_id"),
                "destination_place_id": orig["destination_place_id"],
                "departure_date": str(orig["departure_date"]),
                "return_date": str(orig["return_date"]),
                "destination_timezone": orig.get("destination_timezone", "UTC"),
                "traveller_count": orig["traveller_count"],
                "intercity_transport": orig["intercity_transport"],
                "local_transport": orig["local_transport"],
                "budget_preference": orig["budget_preference"],
                "budget_target": orig.get("budget_target"),
                "budget_currency": orig["budget_currency"],
                "travel_pace": orig["travel_pace"],
                "travel_interests": orig.get("travel_interests") or [],
                "trip_preferences": orig.get("trip_preferences") or {},
                "status": "draft",
                "itinerary_version": 1,
            },
        )
        raw_days = self.repo.get_days_with_activities(db, trip_id)
        days_copy = []
        for d in raw_days:
            acts_copy = [
                {
                    "place_id": a.get("place_id"),
                    "activity_type": a.get("activity_type", "sightseeing"),
                    "user_title": a.get("user_title"),
                    "user_notes": a.get("user_notes", ""),
                    "preferred_time_window": a.get("preferred_time_window"),
                    "user_selected_time_start": a.get("user_selected_time_start"),
                    "user_selected_time_end": a.get("user_selected_time_end"),
                    "display_order": a.get("display_order", 0),
                    "is_user_added": bool(a.get("is_user_added", False)),
                }
                for a in (d.get("activities") or [])
            ]
            days_copy.append(
                {
                    "trip_id": new_row["id"],
                    "day_number": d["day_number"],
                    "trip_date": str(d["trip_date"]),
                    "title": d.get("title", ""),
                    "theme": d.get("theme", ""),
                    "user_notes": d.get("user_notes", ""),
                    "activities": acts_copy,
                }
            )
        if days_copy:
            self.repo.replace_days_and_activities(db, new_row["id"], days_copy)

        self.versioning.record_version(
            db,
            trip_id=new_row["id"],
            user_id=user_id,
            next_version=1,
            version_label="Duplicated Trip",
            change_summary=f"Duplicated from trip {trip_id[:8]}.",
            user_action="duplicate",
        )
        return self._row_to_summary(new_row, has_days=len(days_copy) > 0)

    def archive_trip(self, db: Any, user_id: str, trip_id: str) -> TripSummary:
        verify_trip_owner(db, user_id, trip_id)
        row = self.repo.update_trip(
            db,
            user_id,
            trip_id,
            {
                "status": "archived",
                "archived_at": datetime.now(timezone.utc).isoformat(),
            },
        )
        return self._row_to_summary(row)

    def restore_trip(self, db: Any, user_id: str, trip_id: str) -> TripSummary:
        existing = verify_trip_owner(db, user_id, trip_id)
        restored_status = evaluate_trip_status(
            current_status="planned",
            departure_date_str=str(existing["departure_date"]),
            return_date_str=str(existing["return_date"]),
            destination_timezone=existing.get("destination_timezone", "UTC"),
            has_itinerary_days=True,
        )
        row = self.repo.update_trip(
            db,
            user_id,
            trip_id,
            {"status": restored_status, "archived_at": None},
        )
        return self._row_to_summary(row)

    def delete_trip(self, db: Any, user_id: str, trip_id: str) -> None:
        verify_trip_owner(db, user_id, trip_id)
        self.repo.delete_trip(db, user_id, trip_id)

    def get_versions(self, db: Any, user_id: str, trip_id: str) -> List[TripVersionRecord]:
        verify_trip_owner(db, user_id, trip_id)
        return self.versioning.get_versions(db, trip_id)
