from collections import defaultdict, deque
from dataclasses import dataclass
import time
from typing import Deque, Dict
from app.core.config import get_settings
from app.services.ai.ai_provider import AIConfigurationError, AIRateLimitError


@dataclass(frozen=True)
class AssistantConfig:
    api_key: str
    model: str
    max_output_tokens: int
    timeout_seconds: float
    daily_message_limit: int
    max_history_messages: int
    max_tool_calls: int
    max_message_length: int
    streaming_enabled: bool


def get_assistant_config() -> AssistantConfig:
    settings = get_settings()
    if not settings.is_openai_configured:
        raise AIConfigurationError(
            "OpenAI API key is not configured. Set OPENAI_API_KEY in backend/.env."
        )
    return AssistantConfig(
        api_key=settings.OPENAI_API_KEY,
        model=settings.OPENAI_MODEL,
        max_output_tokens=settings.OPENAI_MAX_OUTPUT_TOKENS,
        timeout_seconds=settings.AI_CHAT_TIMEOUT_SECONDS,
        daily_message_limit=settings.AI_CHAT_DAILY_MESSAGE_LIMIT,
        max_history_messages=settings.AI_CHAT_MAX_HISTORY_MESSAGES,
        max_tool_calls=settings.AI_CHAT_MAX_TOOL_CALLS,
        max_message_length=settings.AI_CHAT_MAX_MESSAGE_LENGTH,
        streaming_enabled=settings.AI_CHAT_STREAMING_ENABLED,
    )


_USER_CHAT_USAGE: Dict[str, Deque[float]] = defaultdict(deque)


def enforce_user_chat_quota(user_id: str) -> None:
    """Enforce per-user 24-hour chat message limit."""
    settings = get_settings()
    limit = max(1, settings.AI_CHAT_DAILY_MESSAGE_LIMIT)
    now = time.monotonic()
    day_window = now - 86400.0

    bucket = _USER_CHAT_USAGE[user_id]
    while bucket and bucket[0] < day_window:
        bucket.popleft()

    if len(bucket) >= limit:
        raise AIRateLimitError(
            f"Daily VEYRA AI message limit ({limit} messages per 24h) reached. Please try again tomorrow."
        )

    bucket.append(now)
