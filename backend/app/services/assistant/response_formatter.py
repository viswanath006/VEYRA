from typing import List, Optional
from app.schemas.assistant import (
    AssistantChatResponse,
    AssistantIntent,
    AssistantPlaceRecommendation,
    AssistantProposalSummary,
    AssistantSource,
)


def build_quick_replies(
    intent: AssistantIntent,
    has_proposal: bool,
    has_active_itinerary: bool,
) -> List[str]:
    if has_proposal:
        return [
            "Ask for another suggestion",
            "Make the schedule more relaxed",
            "Check opening hours for this change",
        ]
    if has_active_itinerary:
        if intent == "itinerary_question":
            return [
                "Make tomorrow less hectic",
                "Find a good café nearby",
                "Reduce unnecessary travel",
            ]
        return [
            "Explain tomorrow's schedule",
            "Suggest nearby attractions",
            "Replace an afternoon activity",
        ]
    return [
        "Suggest top nature places",
        "Find historical landmarks",
        "Recommend food & culture spots",
    ]


def format_chat_response(
    message_id: str,
    conversation_id: str,
    assistant_message: str,
    intent: AssistantIntent,
    sources: List[AssistantSource],
    recommendations: List[AssistantPlaceRecommendation],
    proposal: Optional[AssistantProposalSummary],
    has_active_itinerary: bool,
) -> AssistantChatResponse:
    # Deduplicate recommendations by placeId
    seen_rec: set[str] = set()
    unique_recs: List[AssistantPlaceRecommendation] = []
    for r in recommendations:
        if r.placeId not in seen_rec:
            seen_rec.add(r.placeId)
            unique_recs.append(r)

    return AssistantChatResponse(
        message_id=message_id,
        conversation_id=conversation_id,
        assistant_message=assistant_message,
        intent=intent,
        sources=sources[:8],
        recommendations=unique_recs[:6],
        proposal=proposal,
        quick_replies=build_quick_replies(
            intent=intent,
            has_proposal=proposal is not None,
            has_active_itinerary=has_active_itinerary,
        ),
        completed=True,
    )
