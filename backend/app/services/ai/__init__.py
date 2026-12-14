from app.services.ai.openai_provider import OpenAIProvider


def get_ai_provider() -> OpenAIProvider:
    return OpenAIProvider()
