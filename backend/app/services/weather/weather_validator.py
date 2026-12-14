from typing import Dict, List
from app.schemas.itinerary import GeneratedItinerary
from app.schemas.weather import (
    DailyForecast,
    WeatherActivityInsight,
    WeatherForecastResponse,
)

OUTDOOR_KEYWORDS = {
    "park",
    "beach",
    "garden",
    "lake",
    "waterfall",
    "fort",
    "hiking",
    "nature",
    "adventure",
    "viewpoint",
    "monument",
}


class WeatherValidator:
    """Matches verified weather forecasts to itinerary days without inventing out-of-range forecasts."""

    def build_day_insights(
        self,
        forecast: WeatherForecastResponse,
        itinerary: GeneratedItinerary | None,
    ) -> List[WeatherActivityInsight]:
        if not itinerary:
            return []

        daily_by_date: Dict[str, DailyForecast] = {
            d.date: d for d in forecast.daily
        }

        insights: List[WeatherActivityInsight] = []
        for day in itinerary.days:
            day_fc = daily_by_date.get(day.date)
            if not day_fc:
                insights.append(
                    WeatherActivityInsight(
                        dayNumber=day.dayNumber,
                        date=day.date,
                        forecastAvailable=False,
                        summary="Forecast not available yet for this date.",
                        conflicts=[],
                        recommendations=[
                            "Check weather again within 7 days of departure."
                        ],
                    )
                )
                continue

            conflicts: List[str] = []
            recs: List[str] = []

            pop = day_fc.precipitationProbability or 0.0
            cond_lower = (day_fc.condition or "").lower()
            is_rainy = pop >= 0.5 or "rain" in cond_lower or "thunderstorm" in cond_lower

            if is_rainy:
                outdoor_acts = [
                    a.place.name
                    for a in day.activities
                    if any(
                        kw in (a.place.veyraCategory or "").lower()
                        or kw in (a.place.primaryType or "").lower()
                        or kw in a.place.name.lower()
                        for kw in OUTDOOR_KEYWORDS
                    )
                ]
                if outdoor_acts:
                    conflicts.append(
                        f"Rain expected ({round(pop * 100)}% chance) during planned outdoor visits: {', '.join(outdoor_acts)}."
                    )
                    recs.append(
                        "Consider swapping an outdoor stop with a museum, café, or indoor cultural attraction using VEYRA AI."
                    )

            if day_fc.tempMaxC is not None and day_fc.tempMaxC >= 36.0:
                recs.append(
                    f"High daytime temperature ({day_fc.tempMaxC:.1f}°C). Schedule outdoor sightseeing early morning or evening."
                )

            summary = (
                f"{day_fc.description.capitalize() if day_fc.description else day_fc.condition or 'Forecast available'}"
                + (
                    f" · {day_fc.tempMinC:.0f}°C–{day_fc.tempMaxC:.0f}°C"
                    if day_fc.tempMinC is not None and day_fc.tempMaxC is not None
                    else ""
                )
            )

            insights.append(
                WeatherActivityInsight(
                    dayNumber=day.dayNumber,
                    date=day.date,
                    forecastAvailable=True,
                    summary=summary,
                    conflicts=conflicts,
                    recommendations=recs,
                )
            )

        return insights
