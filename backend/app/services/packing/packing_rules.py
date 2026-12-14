from typing import List
import uuid
from app.schemas.weather import PackingGenerateRequest, PackingItemSchema


def generate_packing_items(req: PackingGenerateRequest) -> List[PackingItemSchema]:
    items: List[PackingItemSchema] = []

    def add(name: str, category: str, reason: str):
        items.append(
            PackingItemSchema(
                id=str(uuid.uuid4()),
                name=name,
                category=category,  # type: ignore[arg-type]
                reason=reason,
            )
        )

    # Clothing
    add(
        f"Everyday outfits ({req.durationDays} day(s))",
        "Clothing",
        f"Sized for your {req.durationDays}-day trip.",
    )
    add(
        "Comfortable walking shoes",
        "Clothing",
        "Recommended for sightseeing transitions.",
    )
    add(
        "Sleepwear & extra socks",
        "Clothing",
        "Standard multi-day travel comfort.",
    )

    # Travel Essentials
    add(
        "Government ID / Passport & travel tickets",
        "Travel Essentials",
        f"Required for {req.transportMode} boarding and check-ins.",
    )
    add(
        "Phone charger & portable power bank",
        "Travel Essentials",
        "Keep maps and itinerary accessible throughout the day.",
    )
    add(
        "Personal toiletries & reusable water bottle",
        "Travel Essentials",
        "Daily essentials for comfortable travel.",
    )

    # Activity-specific
    lower_interests = " ".join(req.interests).lower()
    if req.itinerary:
        lower_interests += " " + " ".join(
            f"{a.place.name} {a.place.veyraCategory or ''}"
            for d in req.itinerary.days
            for a in d.activities
        ).lower()

    if any(k in lower_interests for k in ("adventure", "hiking", "trek", "nature")):
        add(
            "Daypack & grip-sole footwear",
            "Activity-Specific",
            "Suggested for outdoor, nature, or hiking stops.",
        )
    if any(k in lower_interests for k in ("beach", "coastal", "waterfront")):
        add(
            "Swimwear, quick-dry towel & sandals",
            "Activity-Specific",
            "Suggested for beach and waterfront visits.",
        )

    # Weather-specific (only when forecast data supports it)
    if req.weatherSummary:
        daily = req.weatherSummary.daily
        has_rain = any(
            (d.precipitationProbability or 0) >= 0.4
            or "rain" in (d.condition or "").lower()
            for d in daily
        )
        has_cold = any(
            d.tempMinC is not None and d.tempMinC <= 15.0 for d in daily
        )
        has_hot = any(
            d.tempMaxC is not None and d.tempMaxC >= 30.0 for d in daily
        )

        if has_rain:
            add(
                "Compact umbrella or rain jacket",
                "Weather-Specific",
                "Rain is forecast during your trip window.",
            )
        if has_cold:
            add(
                "Light jacket or warm layering sweater",
                "Weather-Specific",
                "Cooler temperatures (<= 15°C) appear in the forecast.",
            )
        if has_hot:
            add(
                "Sunscreen, sunglasses & sun hat",
                "Weather-Specific",
                "Warm daytime temperatures (>= 30°C) appear in the forecast.",
            )

    return items
