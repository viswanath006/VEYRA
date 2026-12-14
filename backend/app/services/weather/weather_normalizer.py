from datetime import datetime, timedelta, timezone
from typing import Any, Dict, List, Optional
from app.schemas.weather import (
    CurrentWeather,
    DailyForecast,
    HourlyForecast,
    WeatherAlert,
    WeatherForecastResponse,
)


def _utc_to_local_dt(ts: int, offset_seconds: int) -> datetime:
    tz = timezone(timedelta(seconds=offset_seconds))
    return datetime.fromtimestamp(ts, tz=timezone.utc).astimezone(tz)


def normalize_openweather(
    raw: Dict[str, Any],
    latitude: float,
    longitude: float,
    provider_name: str = "openweather",
) -> WeatherForecastResponse:
    offset = int(raw.get("timezone_offset") or 0)
    retrieved_at = datetime.now(timezone.utc).isoformat()

    current_obj: Optional[CurrentWeather] = None
    raw_curr = raw.get("current")
    if isinstance(raw_curr, dict):
        w0 = (raw_curr.get("weather") or [{}])[0]
        rain_1h = (raw_curr.get("rain") or {}).get("1h")
        current_obj = CurrentWeather(
            temperatureC=raw_curr.get("temp"),
            feelsLikeC=raw_curr.get("feels_like"),
            humidityPercent=raw_curr.get("humidity"),
            windSpeedMps=raw_curr.get("wind_speed"),
            cloudCoverPercent=raw_curr.get("clouds"),
            condition=w0.get("main"),
            description=w0.get("description"),
            rainMm1h=rain_1h,
        )

    hourly_list: List[HourlyForecast] = []
    for h in (raw.get("hourly") or [])[:48]:
        ts = h.get("dt")
        if ts is None:
            continue
        local_dt = _utc_to_local_dt(int(ts), offset)
        w0 = (h.get("weather") or [{}])[0]
        hourly_list.append(
            HourlyForecast(
                dtIso=local_dt.isoformat(),
                localTime=local_dt.strftime("%Y-%m-%d %H:%M"),
                temperatureC=h.get("temp"),
                precipitationProbability=h.get("pop"),
                rainMm=(h.get("rain") or {}).get("1h"),
                condition=w0.get("main"),
                description=w0.get("description"),
            )
        )

    daily_list: List[DailyForecast] = []
    for d in (raw.get("daily") or [])[:8]:
        ts = d.get("dt")
        if ts is None:
            continue
        local_dt = _utc_to_local_dt(int(ts), offset)
        temp = d.get("temp") or {}
        w0 = (d.get("weather") or [{}])[0]
        daily_list.append(
            DailyForecast(
                date=local_dt.strftime("%Y-%m-%d"),
                tempMinC=temp.get("min"),
                tempMaxC=temp.get("max"),
                precipitationProbability=d.get("pop"),
                rainMm=d.get("rain"),
                condition=w0.get("main"),
                description=w0.get("description"),
            )
        )

    alerts_list: List[WeatherAlert] = []
    for a in raw.get("alerts") or []:
        start_ts = int(a.get("start") or 0)
        end_ts = int(a.get("end") or 0)
        alerts_list.append(
            WeatherAlert(
                senderName=a.get("sender_name"),
                event=a.get("event") or "Weather Advisory",
                startIso=_utc_to_local_dt(start_ts, offset).isoformat()
                if start_ts
                else retrieved_at,
                endIso=_utc_to_local_dt(end_ts, offset).isoformat()
                if end_ts
                else retrieved_at,
                description=a.get("description") or "",
            )
        )

    return WeatherForecastResponse(
        provider=provider_name,
        latitude=latitude,
        longitude=longitude,
        timezone=raw.get("timezone"),
        retrievedAt=retrieved_at,
        current=current_obj,
        hourly=hourly_list,
        daily=daily_list,
        alerts=alerts_list,
    )
