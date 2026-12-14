import json
from typing import Any, AsyncIterator, Dict, List
import uuid
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.responses import StreamingResponse
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from app.api.dependencies.auth import get_current_user
from app.core.config import get_settings
from app.database.supabase_client import get_supabase_client
from app.schemas.assistant import (
    ApplyProposalRequest,
    ApplyProposalResponse,
    AssistantMessageRecord,
    AssistantProposalSummary,
    ConversationCreateRequest,
    ConversationRecord,
    SendMessageRequest,
)
from app.schemas.response import ApiResponse
from app.services.ai.ai_provider import AIProviderError
from app.services.assistant import (
    get_assistant_provider,
    get_conversation_manager,
    get_proposal_manager,
)
from app.services.assistant.action_proposals import ActionProposalManager
from app.services.assistant.assistant_config import enforce_user_chat_quota
from app.services.assistant.assistant_context import (
    build_bounded_context_summary,
    build_bounded_history_messages,
)
from app.services.assistant.assistant_prompts import (
    ASSISTANT_SYSTEM_INSTRUCTIONS,
    classify_intent,
)
from app.services.assistant.assistant_provider import AssistantProvider
from app.services.assistant.conversation_manager import ConversationManager
from app.services.assistant.response_formatter import format_chat_response
from app.services.assistant.tool_executor import AssistantToolExecutor
from app.services.discovery import get_discovery_service
from app.services.maps import get_routes_service

router = APIRouter(prefix="/assistant", tags=["Travel Assistant"])
bearer_scheme = HTTPBearer(auto_error=False)


def _get_authed_supabase(credentials: HTTPAuthorizationCredentials | None):
    client = get_supabase_client()
    if client is None:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Database service is not configured.",
        )
    if credentials and credentials.credentials:
        client.postgrest.auth(credentials.credentials)
    return client


def _sse_event(event_type: str, data: Dict[str, Any]) -> str:
    return f"event: {event_type}\ndata: {json.dumps(data)}\n\n"


@router.post(
    "/conversations",
    response_model=ApiResponse[ConversationRecord],
    status_code=status.HTTP_201_CREATED,
)
async def create_conversation(
    payload: ConversationCreateRequest,
    current_user: Dict[str, Any] = Depends(get_current_user),
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    manager: ConversationManager = Depends(get_conversation_manager),
) -> ApiResponse[ConversationRecord]:
    db = _get_authed_supabase(credentials)
    conv = manager.create_conversation(
        db_client=db,
        user_id=current_user["id"],
        title=payload.title or "New Travel Conversation",
    )
    return ApiResponse(message="Conversation created", data=conv)


@router.get("/conversations", response_model=ApiResponse[List[ConversationRecord]])
async def list_conversations(
    current_user: Dict[str, Any] = Depends(get_current_user),
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    manager: ConversationManager = Depends(get_conversation_manager),
) -> ApiResponse[List[ConversationRecord]]:
    db = _get_authed_supabase(credentials)
    items = manager.list_conversations(db_client=db, user_id=current_user["id"])
    return ApiResponse(message="Conversations retrieved", data=items)


@router.get(
    "/conversations/{conversation_id}",
    response_model=ApiResponse[ConversationRecord],
)
async def get_conversation(
    conversation_id: str,
    current_user: Dict[str, Any] = Depends(get_current_user),
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    manager: ConversationManager = Depends(get_conversation_manager),
) -> ApiResponse[ConversationRecord]:
    db = _get_authed_supabase(credentials)
    conv = manager.get_conversation(db, current_user["id"], conversation_id)
    return ApiResponse(message="Conversation retrieved", data=conv)


@router.get(
    "/conversations/{conversation_id}/messages",
    response_model=ApiResponse[List[AssistantMessageRecord]],
)
async def list_messages(
    conversation_id: str,
    current_user: Dict[str, Any] = Depends(get_current_user),
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    manager: ConversationManager = Depends(get_conversation_manager),
) -> ApiResponse[List[AssistantMessageRecord]]:
    db = _get_authed_supabase(credentials)
    msgs = manager.list_messages(db, current_user["id"], conversation_id)
    return ApiResponse(message="Messages retrieved", data=msgs)


@router.delete(
    "/conversations/{conversation_id}",
    response_model=ApiResponse[dict],
)
async def delete_conversation(
    conversation_id: str,
    current_user: Dict[str, Any] = Depends(get_current_user),
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    manager: ConversationManager = Depends(get_conversation_manager),
) -> ApiResponse[dict]:
    db = _get_authed_supabase(credentials)
    manager.delete_conversation(db, current_user["id"], conversation_id)
    return ApiResponse(
        message="Conversation deleted",
        data={"conversation_id": conversation_id, "deleted": True},
    )


@router.post("/conversations/{conversation_id}/messages/stream")
async def stream_message(
    conversation_id: str,
    payload: SendMessageRequest,
    current_user: Dict[str, Any] = Depends(get_current_user),
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    manager: ConversationManager = Depends(get_conversation_manager),
    provider: AssistantProvider = Depends(get_assistant_provider),
    proposal_manager: ActionProposalManager = Depends(get_proposal_manager),
):
    settings = get_settings()
    cleaned_content = payload.content.strip()
    if not cleaned_content:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Message content cannot be empty.",
        )
    if len(cleaned_content) > settings.AI_CHAT_MAX_MESSAGE_LENGTH:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Message exceeds maximum length ({settings.AI_CHAT_MAX_MESSAGE_LENGTH} characters).",
        )

    enforce_user_chat_quota(current_user["id"])

    db = _get_authed_supabase(credentials)
    # Verify conversation ownership and fetch bounded history
    history = manager.list_messages(
        db,
        current_user["id"],
        conversation_id,
        limit=settings.AI_CHAT_MAX_HISTORY_MESSAGES,
    )

    # Save user message immediately
    manager.save_message(
        db_client=db,
        conversation_id=conversation_id,
        role="user",
        content=cleaned_content,
        message_status="completed",
    )

    context_summary = build_bounded_context_summary(
        itinerary=payload.activeItinerary,
        trip_brief=payload.tripBrief,
    )
    system_instructions = f"{ASSISTANT_SYSTEM_INSTRUCTIONS}\n\n{context_summary}"

    input_messages: List[Dict[str, Any]] = build_bounded_history_messages(
        history, max_messages=settings.AI_CHAT_MAX_HISTORY_MESSAGES
    )
    input_messages.append({"role": "user", "content": cleaned_content})

    tool_executor = AssistantToolExecutor(
        discovery_service=get_discovery_service(),
        routes_service=get_routes_service(),
        proposal_manager=proposal_manager,
        active_itinerary=payload.activeItinerary,
        user_id=current_user["id"],
        conversation_id=conversation_id,
        db_client=db,
        max_tool_calls=settings.AI_CHAT_MAX_TOOL_CALLS,
    )

    intent = classify_intent(cleaned_content)
    assistant_msg_id = str(uuid.uuid4())

    async def event_generator() -> AsyncIterator[str]:
        yield _sse_event(
            "message_started",
            {"message_id": assistant_msg_id, "conversation_id": conversation_id},
        )

        accumulated_text: List[str] = []
        try:
            async for event in provider.stream_response(
                system_instructions=system_instructions,
                input_messages=input_messages,
                tool_executor=tool_executor,
            ):
                ev_type = event["type"]
                if ev_type == "assistant_text_delta":
                    accumulated_text.append(event["delta"])
                    yield _sse_event("assistant_text_delta", {"delta": event["delta"]})
                elif ev_type in ("tool_started", "tool_completed", "proposal_created"):
                    yield _sse_event(ev_type, event)

            full_text = "".join(accumulated_text).strip()
            formatted = format_chat_response(
                message_id=assistant_msg_id,
                conversation_id=conversation_id,
                assistant_message=full_text,
                intent=intent,
                sources=tool_executor.sources,
                recommendations=tool_executor.recommendations,
                proposal=tool_executor.latest_proposal,
                has_active_itinerary=payload.activeItinerary is not None,
            )

            # Persist completed assistant message with safe metadata
            saved = manager.save_message(
                db_client=db,
                conversation_id=conversation_id,
                role="assistant",
                content=full_text,
                message_status="completed",
                metadata={
                    "intent": formatted.intent,
                    "sources": [s.model_dump() for s in formatted.sources],
                    "recommendations": [r.model_dump() for r in formatted.recommendations],
                    "proposal": (
                        formatted.proposal.model_dump() if formatted.proposal else None
                    ),
                    "quick_replies": formatted.quick_replies,
                },
            )
            formatted.message_id = saved.id

            yield _sse_event("message_completed", formatted.model_dump())

        except AIProviderError as exc:
            yield _sse_event(
                "error", {"code": exc.code, "message": exc.message}
            )
        except Exception:
            yield _sse_event(
                "error",
                {
                    "code": "ASSISTANT_STREAM_ERROR",
                    "message": "VEYRA AI encountered an unexpected issue while responding.",
                },
            )

    return StreamingResponse(
        event_generator(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no",
        },
    )


@router.post(
    "/proposals/{proposal_id}/apply",
    response_model=ApiResponse[ApplyProposalResponse],
)
async def apply_proposal(
    proposal_id: str,
    payload: ApplyProposalRequest,
    current_user: Dict[str, Any] = Depends(get_current_user),
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    proposal_manager: ActionProposalManager = Depends(get_proposal_manager),
) -> ApiResponse[ApplyProposalResponse]:
    db = _get_authed_supabase(credentials)
    result = await proposal_manager.apply_proposal(
        db_client=db,
        user_id=current_user["id"],
        proposal_id=proposal_id,
        active_itinerary=payload.activeItinerary,
        trip_brief=payload.tripBrief,
    )
    return ApiResponse(message="Itinerary proposal applied", data=result)


@router.post(
    "/proposals/{proposal_id}/discard",
    response_model=ApiResponse[AssistantProposalSummary],
)
async def discard_proposal(
    proposal_id: str,
    current_user: Dict[str, Any] = Depends(get_current_user),
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    proposal_manager: ActionProposalManager = Depends(get_proposal_manager),
) -> ApiResponse[AssistantProposalSummary]:
    db = _get_authed_supabase(credentials)
    result = proposal_manager.discard_proposal(
        db_client=db,
        user_id=current_user["id"],
        proposal_id=proposal_id,
    )
    return ApiResponse(message="Itinerary proposal discarded", data=result)
