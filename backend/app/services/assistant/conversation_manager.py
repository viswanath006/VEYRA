from typing import Any, Dict, List
from fastapi import HTTPException, status
from app.schemas.assistant import AssistantMessageRecord, ConversationRecord


class ConversationManager:
    """Manages persistent travel assistant conversations and messages via RLS-scoped Supabase."""

    def create_conversation(
        self, db_client: Any, user_id: str, title: str
    ) -> ConversationRecord:
        if db_client is None:
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail="Database service is not configured.",
            )
        resp = (
            db_client.table("travel_assistant_conversations")
            .insert({"user_id": user_id, "title": title.strip()[:120]})
            .execute()
        )
        rows = resp.data or []
        if not rows:
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Unable to create conversation.",
            )
        return ConversationRecord(**rows[0])

    def list_conversations(
        self, db_client: Any, user_id: str
    ) -> List[ConversationRecord]:
        if db_client is None:
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail="Database service is not configured.",
            )
        resp = (
            db_client.table("travel_assistant_conversations")
            .select("*")
            .eq("user_id", user_id)
            .order("updated_at", desc=True)
            .limit(30)
            .execute()
        )
        return [ConversationRecord(**r) for r in (resp.data or [])]

    def get_conversation(
        self, db_client: Any, user_id: str, conversation_id: str
    ) -> ConversationRecord:
        if db_client is None:
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail="Database service is not configured.",
            )
        resp = (
            db_client.table("travel_assistant_conversations")
            .select("*")
            .eq("id", conversation_id)
            .eq("user_id", user_id)
            .maybe_single()
            .execute()
        )
        if not resp.data:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Conversation not found or access denied.",
            )
        return ConversationRecord(**resp.data)

    def delete_conversation(
        self, db_client: Any, user_id: str, conversation_id: str
    ) -> None:
        self.get_conversation(db_client, user_id, conversation_id)
        db_client.table("travel_assistant_conversations").delete().eq(
            "id", conversation_id
        ).eq("user_id", user_id).execute()

    def list_messages(
        self,
        db_client: Any,
        user_id: str,
        conversation_id: str,
        limit: int = 50,
    ) -> List[AssistantMessageRecord]:
        # Ownership check first
        self.get_conversation(db_client, user_id, conversation_id)
        resp = (
            db_client.table("travel_assistant_messages")
            .select("*")
            .eq("conversation_id", conversation_id)
            .order("created_at", desc=False)
            .limit(limit)
            .execute()
        )
        return [AssistantMessageRecord(**r) for r in (resp.data or [])]

    def save_message(
        self,
        db_client: Any,
        conversation_id: str,
        role: str,
        content: str,
        message_status: str = "completed",
        metadata: Dict[str, Any] | None = None,
    ) -> AssistantMessageRecord:
        resp = (
            db_client.table("travel_assistant_messages")
            .insert(
                {
                    "conversation_id": conversation_id,
                    "role": role,
                    "content": content,
                    "message_status": message_status,
                    "metadata": metadata or {},
                }
            )
            .execute()
        )
        rows = resp.data or []
        if not rows:
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Unable to save message.",
            )
        return AssistantMessageRecord(**rows[0])
