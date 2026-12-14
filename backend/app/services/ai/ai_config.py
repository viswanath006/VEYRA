from collections import defaultdict, deque
from dataclasses import dataclass
import time
from typing import Deque, Dict
from app.core.config import get_settings
from app.services.ai.ai_provider import AIConfigurationError, AIRateLimitError


@dataclass(frozen=True)
class AIConfig:
    api_key: str
    model: str
    max_output_tokens: int
    timeout_seconds: float
    daily_limit: int


def get_ai_config() -> AIConfig:
    settings = get_settings()
    if not settings.is_openai_configured:
        raise AIConfigurationError(
            "OpenAI API key is not configured. Set OPENAI_API_KEY in backend/.env."
        )
    return AIConfig(
        api_key=settings.OPENAI_API_KEY,
        model=settings.OPENAI_MODEL,
        max_output_tokens=settings.OPENAI_MAX_OUTPUT_TOKENS,
        timeout_seconds=settings.OPENAI_TIMEOUT_SECONDS,
        daily_limit=settings.AI_DAILY_GENERATION_LIMIT,
    )


_USER_AI_USAGE: Dict[str, Deque[float]] = defaultdict(deque)


def enforce_user_ai_quota(user_id: str) -> None:
    """Enforce per-user 24-hour AI generation limit to prevent abuse."""
    settings = get_settings()
    limit = max(1, settings.AI_DAILY_GENERATION_LIMIT)
    now = time.monotonic()
    day_window = now - 86400.0

    bucket = _USER_AI_USAGE[user_id]
    while bucket and bucket[0] < day_window:
        bucket.popleft()

    if len(bucket) >= limit:
        raise AIRateLimitError(
            f"Daily AI itinerary generation limit ({limit} per 24h) reached. Please try again later."
        )

    bucket.append(now)
