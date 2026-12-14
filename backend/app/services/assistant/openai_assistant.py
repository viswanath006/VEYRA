from typing import Any, AsyncIterator, Dict, List
import openai
from openai import AsyncOpenAI
from app.services.ai.ai_provider import (
    AIOutputValidationError,
    AIProviderError,
    AIRateLimitError,
    AIRefusalError,
    AITimeoutError,
)
from app.services.assistant.assistant_config import get_assistant_config
from app.services.assistant.assistant_provider import AssistantProvider
from app.services.assistant.assistant_tools import ASSISTANT_TOOL_DEFINITIONS
from app.services.assistant.tool_executor import (
    TOOL_FRIENDLY_LABELS,
    AssistantToolExecutor,
)


class OpenAIAssistantProvider(AssistantProvider):
    """Streaming OpenAI Responses API assistant with bounded function calling."""

    provider_name = "openai"

    async def stream_response(
        self,
        system_instructions: str,
        input_messages: List[Dict[str, Any]],
        tool_executor: AssistantToolExecutor,
    ) -> AsyncIterator[Dict[str, Any]]:
        config = get_assistant_config()
        client = AsyncOpenAI(
            api_key=config.api_key,
            timeout=config.timeout_seconds,
            max_retries=1,
        )

        current_input: List[Any] = list(input_messages)
        max_rounds = config.max_tool_calls + 1

        for _round in range(max_rounds):
            pending_tool_calls: List[Dict[str, str]] = []
            current_calls_by_id: Dict[str, Dict[str, str]] = {}

            try:
                stream = await client.responses.create(
                    model=config.model,
                    instructions=system_instructions,
                    input=current_input,
                    tools=ASSISTANT_TOOL_DEFINITIONS,
                    max_output_tokens=config.max_output_tokens,
                    stream=True,
                )

                async for event in stream:
                    ev_type = getattr(event, "type", "")

                    if ev_type == "response.output_text.delta":
                        delta = getattr(event, "delta", "")
                        if delta:
                            yield {"type": "assistant_text_delta", "delta": delta}

                    elif ev_type == "response.output_item.added":
                        item = getattr(event, "item", None)
                        if item and getattr(item, "type", None) == "function_call":
                            call_id = getattr(item, "call_id", "") or getattr(item, "id", "")
                            name = getattr(item, "name", "")
                            current_calls_by_id[call_id] = {
                                "id": getattr(item, "id", call_id),
                                "call_id": call_id,
                                "name": name,
                                "arguments": getattr(item, "arguments", "") or "",
                            }

                    elif ev_type == "response.function_call_arguments.delta":
                        item_id = getattr(event, "item_id", "")
                        delta = getattr(event, "delta", "")
                        for call in current_calls_by_id.values():
                            if call["id"] == item_id or call["call_id"] == item_id:
                                call["arguments"] += delta

                    elif ev_type == "response.function_call_arguments.done":
                        item_id = getattr(event, "item_id", "")
                        args_str = getattr(event, "arguments", "")
                        for call in current_calls_by_id.values():
                            if call["id"] == item_id or call["call_id"] == item_id:
                                if args_str:
                                    call["arguments"] = args_str
                                pending_tool_calls.append(call)

                    elif ev_type == "response.incomplete":
                        raise AIOutputValidationError("Assistant response was incomplete.")

                    elif ev_type == "response.refusal.delta":
                        raise AIRefusalError("Assistant declined to fulfill this request.")

            except openai.APITimeoutError as exc:
                raise AITimeoutError("VEYRA AI timed out while responding.") from exc
            except openai.RateLimitError as exc:
                raise AIRateLimitError("VEYRA AI rate limit reached. Please try again shortly.") from exc
            except openai.AuthenticationError as exc:
                raise AIProviderError(
                    "OpenAI API key was rejected.", status_code=502, code="AI_AUTH_ERROR"
                ) from exc
            except openai.APIError as exc:
                raise AIProviderError("OpenAI service returned an unexpected error.") from exc

            if not pending_tool_calls:
                return

            # Execute requested tools and append outputs for the next round
            for call in pending_tool_calls:
                tool_name = call["name"]
                friendly = TOOL_FRIENDLY_LABELS.get(tool_name, f"Running {tool_name}")
                yield {
                    "type": "tool_started",
                    "tool": tool_name,
                    "label": friendly,
                }

                output_str = await tool_executor.execute(tool_name, call["arguments"])

                yield {
                    "type": "tool_completed",
                    "tool": tool_name,
                    "label": friendly,
                }

                if tool_name == "propose_itinerary_revision" and tool_executor.latest_proposal:
                    yield {
                        "type": "proposal_created",
                        "proposal": tool_executor.latest_proposal.model_dump(),
                    }

                current_input.append(
                    {
                        "type": "function_call",
                        "call_id": call["call_id"],
                        "name": tool_name,
                        "arguments": call["arguments"],
                    }
                )
                current_input.append(
                    {
                        "type": "function_call_output",
                        "call_id": call["call_id"],
                        "output": output_str,
                    }
                )
