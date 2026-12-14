from datetime import date, datetime, timezone
from zoneinfo import ZoneInfo
from app.schemas.trips import TripStatus


def evaluate_trip_status(
    current_status: str,
    departure_date_str: str,
    return_date_str: str,
    destination_timezone: str = "UTC",
    has_itinerary_days: bool = True,
) -> TripStatus:
    """
    Automatically evaluate trip lifecycle status while preserving manual 'archived' status.
    """
    if current_status == "archived":
        return "archived"
    if current_status == "draft" and not has_itinerary_days:
        return "draft"

    try:
        tz = ZoneInfo(destination_timezone or "UTC")
    except Exception:
        tz = timezone.utc

    today_local = datetime.now(tz).date()
    dep = date.fromisoformat(departure_date_str)
    ret = date.fromisoformat(return_date_str)

    if today_local < dep:
        return "planned"
    if dep <= today_local <= ret:
        return "ongoing"
    return "completed"
