import json
from typing import Any, Dict
import openai
from openai import AsyncOpenAI
from app.services.ai.ai_config import get_ai_config
from app.services.ai.ai_provider import (
    AIOutputValidationError,
    AIProvider,
    AIProviderError,
    AIRateLimitError,
    AIRefusalError,
    AITimeoutError,
)


class OpenAIProvider(AIProvider):
    """Official OpenAI Responses API provider with Structured Outputs."""

    provider_name = "openai"

    async def generate_structured_itinerary(
        self,
        system_prompt: str,
        user_prompt: str,
        json_schema: Dict[str, Any],
        schema_name: str = "veyra_itinerary_proposal",
    ) -> Dict[str, Any]:
        config = get_ai_config()
        client = AsyncOpenAI(
            api_key=config.api_key,
            timeout=config.timeout_seconds,
            max_retries=1,
        )

        try:
            response = await client.responses.create(
                model=config.model,
                input=[
                    {"role": "system", "content": system_prompt},
                    {"role": "user", "content": user_prompt},
                ],
                max_output_tokens=config.max_output_tokens,
                text={
                    "format": {
                        "type": "json_schema",
                        "name": schema_name,
                        "strict": True,
                        "schema": json_schema,
                    }
                },
            )
        except openai.APITimeoutError as exc:
            raise AITimeoutError() from exc
        except openai.RateLimitError as exc:
            raise AIRateLimitError("OpenAI API rate limit or quota exceeded.") from exc
        except openai.AuthenticationError as exc:
            raise AIProviderError(
                "OpenAI API key was rejected.", status_code=502, code="AI_AUTH_ERROR"
            ) from exc
        except openai.BadRequestError as exc:
            raise AIProviderError(
                "AI model or request format is unsupported.",
                status_code=400,
                code="AI_BAD_REQUEST",
            ) from exc
        except openai.APIError as exc:
            raise AIProviderError("OpenAI service returned an unexpected error.") from exc

        status = getattr(response, "status", None)
        if status == "incomplete":
            raise AIOutputValidationError(
                "AI response was incomplete (token limit or interruption)."
            )

        # Inspect output items for refusals
        for item in getattr(response, "output", None) or []:
            for content in getattr(item, "content", None) or []:
                if getattr(content, "type", None) == "refusal":
                    raise AIRefusalError(
                        getattr(content, "refusal", None)
                        or "AI refused to generate this itinerary."
                    )

        output_text = getattr(response, "output_text", None)
        if not output_text:
            raise AIOutputValidationError("AI returned an empty response.")

        try:
            return json.loads(output_text)
        except ValueError as exc:
            raise AIOutputValidationError("AI returned invalid JSON.") from exc
