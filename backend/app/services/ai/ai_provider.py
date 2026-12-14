from abc import ABC, abstractmethod
from typing import Any, Dict


class AIProviderError(Exception):
    """Base error for AI provider operations."""

    def __init__(self, message: str, status_code: int = 502, code: str = "AI_ERROR"):
        self.message = message
        self.status_code = status_code
        self.code = code
        super().__init__(message)


class AIConfigurationError(AIProviderError):
    def __init__(self, message: str = "AI service is not configured."):
        super().__init__(message, status_code=503, code="AI_NOT_CONFIGURED")


class AIRateLimitError(AIProviderError):
    def __init__(self, message: str = "AI usage limit or rate limit exceeded."):
        super().__init__(message, status_code=429, code="AI_RATE_LIMITED")


class AITimeoutError(AIProviderError):
    def __init__(self, message: str = "AI itinerary generation timed out."):
        super().__init__(message, status_code=504, code="AI_TIMEOUT")


class AIRefusalError(AIProviderError):
    def __init__(self, message: str = "AI refused or could not complete the request."):
        super().__init__(message, status_code=422, code="AI_REFUSAL")


class AIOutputValidationError(AIProviderError):
    def __init__(self, message: str = "AI output failed structural validation."):
        super().__init__(message, status_code=502, code="AI_INVALID_OUTPUT")


class AIProvider(ABC):
    """Abstract interface for structured itinerary proposal generation."""

    provider_name: str = "base"

    @abstractmethod
    async def generate_structured_itinerary(
        self,
        system_prompt: str,
        user_prompt: str,
        json_schema: Dict[str, Any],
        schema_name: str = "veyra_itinerary_proposal",
    ) -> Dict[str, Any]:
        ...
