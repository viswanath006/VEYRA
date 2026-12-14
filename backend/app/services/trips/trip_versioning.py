from typing import Any, List
from app.schemas.trips import TripVersionRecord
from app.services.trips.trip_repository import TripRepository


class TripVersioningService:
    """Manages trip version history metadata without storing restricted provider dumps."""

    def __init__(self, repo: TripRepository | None = None):
        self.repo = repo or TripRepository()

    def record_version(
        self,
        db: Any,
        trip_id: str,
        user_id: str,
        next_version: int,
        version_label: str,
        change_summary: str,
        user_action: str,
    ) -> TripVersionRecord:
        row = self.repo.insert_version(
            db,
            {
                "trip_id": trip_id,
                "version_number": next_version,
                "version_label": version_label[:80],
                "change_summary": change_summary[:300],
                "user_action": user_action,
                "created_by": user_id,
            },
        )
        return TripVersionRecord(**row)

    def get_versions(self, db: Any, trip_id: str) -> List[TripVersionRecord]:
        rows = self.repo.list_versions(db, trip_id)
        return [TripVersionRecord(**r) for r in rows]
