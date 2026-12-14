from datetime import datetime, timezone
from typing import Any, Dict, List, Optional
from urllib.parse import quote
from app.schemas.discovery import (
    DiscoveryCategoryId,
    OpeningHoursInfo,
    PhotoAttribution,
    Place,
    PlacePhotoRef,
)
from app.services.discovery.category_mapping import CATEGORY_DEFINITIONS


def _parse_opening_hours(raw_hours: Optional[Dict[str, Any]]) -> Optional[OpeningHoursInfo]:
    if not raw_hours:
        return None
    return OpeningHoursInfo(
        openNow=raw_hours.get("openNow"),
        weekdayDescriptions=raw_hours.get("weekdayDescriptions") or [],
        nextOpenTime=raw_hours.get("nextOpenTime"),
        nextCloseTime=raw_hours.get("nextCloseTime"),
    )


def _infer_veyra_category(
    types: List[str],
    primary_type: Optional[str],
    fallback_category: DiscoveryCategoryId,
) -> str:
    candidate_types = set(types)
    if primary_type:
        candidate_types.add(primary_type)

    for cat_id, cat_def in CATEGORY_DEFINITIONS.items():
        if cat_id == "all":
            continue
        if candidate_types.intersection(cat_def.includedTypes):
            return cat_def.label

    return CATEGORY_DEFINITIONS.get(fallback_category, CATEGORY_DEFINITIONS["all"]).label


def normalize_place(
    raw: Dict[str, Any],
    provider_name: str = "google_places",
    fallback_category: DiscoveryCategoryId = "all",
    max_photos: int = 5,
) -> Optional[Place]:
    """Normalize a Google Places API v1 place object into VEYRA's Place model."""
    place_id = raw.get("id")
    if not place_id:
        return None

    display_name = (raw.get("displayName") or {}).get("text")
    if not display_name:
        return None

    location = raw.get("location") or {}
    lat = location.get("latitude")
    lng = location.get("longitude")

    types = raw.get("types") or []
    primary_type = raw.get("primaryType")
    primary_type_display = (raw.get("primaryTypeDisplayName") or {}).get("text")

    raw_photos = (raw.get("photos") or [])[:max_photos]
    photos: List[PlacePhotoRef] = []
    for p in raw_photos:
        name = p.get("name")
        if not name:
            continue
        attributions = [
            PhotoAttribution(
                displayName=attr.get("displayName"),
                uri=attr.get("uri"),
                photoUri=attr.get("photoUri"),
            )
            for attr in (p.get("authorAttributions") or [])
        ]
        encoded_name = quote(name, safe="")
        photos.append(
            PlacePhotoRef(
                name=name,
                widthPx=p.get("widthPx"),
                heightPx=p.get("heightPx"),
                proxyUrl=f"/api/v1/discovery/photos?name={encoded_name}&max_width=900",
                authorAttributions=attributions,
            )
        )

    current_hours = _parse_opening_hours(raw.get("currentOpeningHours"))
    regular_hours = _parse_opening_hours(raw.get("regularOpeningHours"))

    hours_desc: Optional[str] = None
    if current_hours and current_hours.weekdayDescriptions:
        hours_desc = " · ".join(current_hours.weekdayDescriptions[:2])
    elif regular_hours and regular_hours.weekdayDescriptions:
        hours_desc = " · ".join(regular_hours.weekdayDescriptions[:2])

    editorial = (raw.get("editorialSummary") or {}).get("text")

    return Place(
        placeId=place_id,
        name=display_name,
        formattedAddress=raw.get("formattedAddress"),
        latitude=float(lat) if lat is not None else None,
        longitude=float(lng) if lng is not None else None,
        primaryType=primary_type,
        primaryTypeDisplayName=primary_type_display,
        veyraCategory=_infer_veyra_category(types, primary_type, fallback_category),
        types=types,
        rating=raw.get("rating"),
        userRatingCount=raw.get("userRatingCount"),
        priceLevel=raw.get("priceLevel"),
        businessStatus=raw.get("businessStatus"),
        editorialSummary=editorial,
        currentOpeningHours=current_hours,
        regularOpeningHours=regular_hours,
        openingHoursDescription=hours_desc,
        websiteUri=raw.get("websiteUri"),
        googleMapsUri=raw.get("googleMapsUri"),
        photos=photos,
        provider=provider_name,
        dataRetrievedAt=datetime.now(timezone.utc).isoformat(),
    )
