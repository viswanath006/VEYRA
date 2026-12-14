from typing import Any, Dict, List, Optional
from fastapi import HTTPException, status


class TripRepository:
    """Supabase PostgreSQL data access layer for trips and all child entities."""

    def insert_trip(self, db: Any, payload: Dict[str, Any]) -> Dict[str, Any]:
        resp = db.table("trips").insert(payload).execute()
        if not resp.data:
            raise HTTPException(status.HTTP_500_INTERNAL_SERVER_ERROR, "Failed to create trip.")
        return resp.data[0]

    def list_trips(self, db: Any, user_id: str) -> List[Dict[str, Any]]:
        resp = (
            db.table("trips")
            .select("*")
            .eq("user_id", user_id)
            .order("updated_at", desc=True)
            .execute()
        )
        return resp.data or []

    def get_trip(self, db: Any, user_id: str, trip_id: str) -> Optional[Dict[str, Any]]:
        resp = (
            db.table("trips")
            .select("*")
            .eq("id", trip_id)
            .eq("user_id", user_id)
            .maybe_single()
            .execute()
        )
        return resp.data

    def update_trip(
        self, db: Any, user_id: str, trip_id: str, updates: Dict[str, Any]
    ) -> Dict[str, Any]:
        resp = (
            db.table("trips")
            .update(updates)
            .eq("id", trip_id)
            .eq("user_id", user_id)
            .execute()
        )
        if not resp.data:
            raise HTTPException(status.HTTP_404_NOT_FOUND, "Trip not found.")
        return resp.data[0]

    def delete_trip(self, db: Any, user_id: str, trip_id: str) -> None:
        db.table("trips").delete().eq("id", trip_id).eq("user_id", user_id).execute()

    def replace_days_and_activities(
        self,
        db: Any,
        trip_id: str,
        days_payload: List[Dict[str, Any]],
    ) -> None:
        # Remove existing days (cascade deletes activities) and insert fresh user-confirmed days
        db.table("trip_days").delete().eq("trip_id", trip_id).execute()

        for day_item in days_payload:
            activities = day_item.pop("activities", [])
            day_resp = db.table("trip_days").insert(day_item).execute()
            if not day_resp.data:
                continue
            day_id = day_resp.data[0]["id"]
            if activities:
                for act in activities:
                    act["trip_day_id"] = day_id
                db.table("trip_activities").insert(activities).execute()

    def get_days_with_activities(self, db: Any, trip_id: str) -> List[Dict[str, Any]]:
        days_resp = (
            db.table("trip_days")
            .select("*")
            .eq("trip_id", trip_id)
            .order("day_number", desc=False)
            .execute()
        )
        days = days_resp.data or []
        for d in days:
            acts_resp = (
                db.table("trip_activities")
                .select("*")
                .eq("trip_day_id", d["id"])
                .order("display_order", desc=False)
                .execute()
            )
            d["activities"] = acts_resp.data or []
        return days

    def insert_version(self, db: Any, payload: Dict[str, Any]) -> Dict[str, Any]:
        resp = db.table("trip_versions").insert(payload).execute()
        return (resp.data or [payload])[0]

    def list_versions(self, db: Any, trip_id: str) -> List[Dict[str, Any]]:
        resp = (
            db.table("trip_versions")
            .select("*")
            .eq("trip_id", trip_id)
            .order("version_number", desc=True)
            .execute()
        )
        return resp.data or []

    def list_expenses(self, db: Any, trip_id: str) -> List[Dict[str, Any]]:
        resp = (
            db.table("trip_expenses")
            .select("*")
            .eq("trip_id", trip_id)
            .order("expense_date", desc=True)
            .execute()
        )
        return resp.data or []

    def list_packing(self, db: Any, trip_id: str) -> List[Dict[str, Any]]:
        resp = (
            db.table("trip_packing_items")
            .select("*")
            .eq("trip_id", trip_id)
            .order("display_order", desc=False)
            .execute()
        )
        return resp.data or []

    def list_notes(self, db: Any, trip_id: str) -> List[Dict[str, Any]]:
        resp = (
            db.table("trip_notes")
            .select("*")
            .eq("trip_id", trip_id)
            .order("updated_at", desc=True)
            .execute()
        )
        return resp.data or []

    def list_attachments(self, db: Any, trip_id: str) -> List[Dict[str, Any]]:
        resp = (
            db.table("trip_attachments")
            .select("id, trip_id, file_name, content_type, file_size_bytes, attachment_type, created_at")
            .eq("trip_id", trip_id)
            .order("created_at", desc=True)
            .execute()
        )
        return resp.data or []
