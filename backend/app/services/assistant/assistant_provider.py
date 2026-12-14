from abc import ABC, abstractmethod
from typing import Any, AsyncIterator, Dict, List
from app.services.assistant.tool_executor import AssistantToolExecutor


class AssistantProvider(ABC):
    """Abstract interface for streaming conversational travel assistant providers."""

    provider_name: str = "base"

    @abstractmethod
    async def stream_response(
        self,
        system_instructions: str,
        input_messages: List[Dict[str, Any]],
        tool_executor: AssistantToolExecutor,
    ) -> AsyncIterator[Dict[str, Any]]:
        ...
