from app.services.assistant.action_proposals import ActionProposalManager
from app.services.assistant.conversation_manager import ConversationManager
from app.services.assistant.openai_assistant import OpenAIAssistantProvider
from app.services.itinerary import get_itinerary_reviser


def get_assistant_provider() -> OpenAIAssistantProvider:
    return OpenAIAssistantProvider()


def get_conversation_manager() -> ConversationManager:
    return ConversationManager()


def get_proposal_manager() -> ActionProposalManager:
    return ActionProposalManager(reviser=get_itinerary_reviser())
