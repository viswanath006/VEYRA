from datetime import datetime, timedelta, timezone
import hashlib
import secrets
from typing import Any, List
from fastapi import HTTPException, status
from app.schemas.trips import (
    ShareLinkCreateRequest,
    ShareLinkCreateResponse,
    ShareLinkRecord,
    SharedTripPublicResponse,
)
from app.services.trips.trip_hydration import TripHydrationService
from app.services.trips.trip_repository import TripRepository


def hash_share_token(raw_token: str) -> str:
    return hashlib.sha256(raw_token.encode("utf-8")).hexdigest()


class TripSharingService:
    """Manages cryptographically random, hash-stored, revocable trip share links."""

    def __init__(
        self,
        repo: TripRepository | None = None,
        hydration: TripHydrationService | None = None,
    ):
        self.repo = repo or TripRepository()
        self.hydration = hydration

    def create_share_link(
        self,
        db: Any,
        user_id: str,
        trip_id: str,
        req: ShareLinkCreateRequest,
    ) -> ShareLinkCreateResponse:
        raw_token = secrets.token_urlsafe(32)
        token_hash = hash_share_token(raw_token)
        expires_at = (
            (datetime.now(timezone.utc) + timedelta(hours=req.expires_in_hours)).isoformat()
            if req.expires_in_hours
            else None
        )

        resp = (
            db.table("trip_share_links")
            .insert(
                {
                    "trip_id": trip_id,
                    "created_by": user_id,
                    "token_hash": token_hash,
                    "include_itinerary": req.include_itinerary,
                    "include_budget": req.include_budget,
                    "include_notes": req.include_notes,
                    "expires_at": expires_at,
                }
            )
            .execute()
        )
        rows = resp.data or []
        if not rows:
            raise HTTPException(
                status.HTTP_500_INTERNAL_SERVER_ERROR,
                "Unable to create sharing link.",
            )
        return ShareLinkCreateResponse(
            share=ShareLinkRecord(**rows[0]),
            share_token=raw_token,
        )

    def list_share_links(self, db: Any, trip_id: str) -> List[ShareLinkRecord]:
        resp = (
            db.table("trip_share_links")
            .select("id, trip_id, include_itinerary, include_budget, include_notes, expires_at, revoked_at, created_at")
            .eq("trip_id", trip_id)
            .order("created_at", desc=True)
            .execute()
        )
        return [ShareLinkRecord(**r) for r in (resp.data or [])]

    def revoke_share_link(
        self, db: Any, user_id: str, trip_id: str, share_id: str
    ) -> ShareLinkRecord:
        now_iso = datetime.now(timezone.utc).isoformat()
        resp = (
            db.table("trip_share_links")
            .update({"revoked_at": now_iso})
            .eq("id", share_id)
            .eq("trip_id", trip_id)
            .eq("created_by", user_id)
            .execute()
        )
        if not resp.data:
            raise HTTPException(status.HTTP_404_NOT_FOUND, "Share link not found.")
        return ShareLinkRecord(**resp.data[0])

    async def resolve_public_share(
        self, db: Any, raw_token: str
    ) -> SharedTripPublicResponse:
        if db is None:
            raise HTTPException(
                status.HTTP_503_SERVICE_UNAVAILABLE, "Database service unavailable."
            )
        if not raw_token or len(raw_token) < 16:
            raise HTTPException(status.HTTP_404_NOT_FOUND, "Invalid share link.")

        token_hash = hash_share_token(raw_token)
        share_resp = (
            db.table("trip_share_links")
            .select("*")
            .eq("token_hash", token_hash)
            .maybe_single()
            .execute()
        )
        share = share_resp.data
        if not share:
            raise HTTPException(status.HTTP_404_NOT_FOUND, "Share link not found.")
        if share.get("revoked_at"):
            raise HTTPException(status.HTTP_410_GONE, "This share link has been revoked.")
        if share.get("expires_at"):
            exp = datetime.fromisoformat(share["expires_at"].replace("Z", "+00:00"))
            if datetime.now(timezone.utc) > exp:
                raise HTTPException(status.HTTP_410_GONE, "This share link has expired.")

        trip_resp = (
            db.table("trips")
            .select("*")
            .eq("id", share["trip_id"])
            .maybe_single()
            .execute()
        )
        trip = trip_resp.data
        if not trip:
            raise HTTPException(status.HTTP_404_NOT_FOUND, "Shared trip not found.")

        from datetime import date

        dep = date.fromisoformat(str(trip["departure_date"]))
        ret = date.fromisoformat(str(trip["return_date"]))
        duration_days = (ret - dep).days + 1

        days = []
        dest_name = None
        if self.hydration:
            dest_place = await self.hydration.resolve_place_safely(
                trip.get("destination_place_id")
            )
            dest_name = dest_place.name if dest_place else None
            if share.get("include_itinerary"):
                raw_days = self.repo.get_days_with_activities(db, trip["id"])
                days = await self.hydration.hydrate_days(raw_days)

        notes = []
        if share.get("include_notes"):
            notes = self.repo.list_notes(db, trip["id"])

        return SharedTripPublicResponse(
            title=trip["title"],
            description=trip.get("description"),
            departure_date=str(trip["departure_date"]),
            return_date=str(trip["return_date"]),
            duration_days=duration_days,
            traveller_count=trip["traveller_count"],
            intercity_transport=trip["intercity_transport"],
            local_transport=trip["local_transport"],
            destination_display_name=dest_name,
            days=days,
            budget_currency=trip["budget_currency"] if share.get("include_budget") else None,
            budget_target=trip.get("budget_target") if share.get("include_budget") else None,
            notes=notes,
        )
