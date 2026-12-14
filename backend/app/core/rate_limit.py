from collections import defaultdict, deque
import time
from typing import Deque, Dict
from fastapi import HTTPException, Request, status
from app.core.config import get_settings

_REQUEST_LOG: Dict[str, Deque[float]] = defaultdict(deque)


async def enforce_maps_rate_limit(request: Request) -> None:
    """Simple sliding-window per-IP rate limiter for public Maps endpoints."""
    settings = get_settings()
    limit = max(1, settings.MAPS_RATE_LIMIT_PER_MINUTE)
    client_ip = request.client.host if request.client else "unknown"
    now = time.monotonic()
    window_start = now - 60.0

    bucket = _REQUEST_LOG[client_ip]
    while bucket and bucket[0] < window_start:
        bucket.popleft()

    if len(bucket) >= limit:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="Too many location or route requests. Please wait a moment and try again.",
        )

    bucket.append(now)
