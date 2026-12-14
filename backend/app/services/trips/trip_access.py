from typing import Any, Dict
from fastapi import HTTPException, status


def verify_trip_owner(db_client: Any, user_id: str, trip_id: str) -> Dict[str, Any]:
    """Verify the trip exists and belongs to the authenticated user."""
    if db_client is None:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Database service is not configured.",
        )
    resp = (
        db_client.table("trips")
        .select("*")
        .eq("id", trip_id)
        .eq("user_id", user_id)
        .maybe_single()
        .execute()
    )
    if not resp.data:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Trip not found or access denied.",
        )
    return resp.data
