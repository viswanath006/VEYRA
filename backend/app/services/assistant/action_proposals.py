from datetime import datetime, timedelta, timezone
from typing import Any, Dict, List, Optional
import uuid
from fastapi import HTTPException, status
from app.schemas.assistant import (
    ApplyProposalResponse,
    AssistantProposalSummary,
    ProposalChangeItem,
)
from app.schemas.itinerary import (
    GeneratedItinerary,
    ItineraryReviseRequest,
    TripBriefRequest,
)
from app.services.assistant.assistant_context import compute_itinerary_version_hash
from app.services.itinerary.itinerary_reviser import ItineraryReviser

PROPOSAL_TTL_MINUTES = 30


class ActionProposalManager:
    """Manages creation, validation, application, and discarding of itinerary proposals."""

    def __init__(self, reviser: Optional[ItineraryReviser] = None):
        self.reviser = reviser

    def build_proposal_payload(
        self,
        revision_type: str,
        affected_day: Optional[int],
        remove_place_id: Optional[str],
        replace_place_id: Optional[str],
        replacement_place_id: Optional[str],
        new_travel_pace: Optional[str],
        instruction: str,
        active_itinerary: Optional[GeneratedItinerary],
        replacement_name: Optional[str] = None,
    ) -> Dict[str, Any]:
        changes: List[Dict[str, Any]] = []
        day_num = affected_day or 1

        if revision_type == "activity_replace" and active_itinerary:
            day = next(
                (d for d in active_itinerary.days if d.dayNumber == day_num), None
            )
            current_act = (
                next((a for a in day.activities if a.placeId == replace_place_id), None)
                if day
                else None
            )
            changes.append(
                ProposalChangeItem(
                    dayNumber=day_num,
                    timeSlot=current_act.startTime if current_act else None,
                    currentLabel=current_act.place.name if current_act else replace_place_id,
                    suggestedLabel=replacement_name or replacement_place_id or "New attraction",
                    reason=instruction,
                ).model_dump()
            )
        elif revision_type == "activity_remove" and active_itinerary:
            day = next(
                (d for d in active_itinerary.days if d.dayNumber == day_num), None
            )
            current_act = (
                next((a for a in day.activities if a.placeId == remove_place_id), None)
                if day
                else None
            )
            changes.append(
                ProposalChangeItem(
                    dayNumber=day_num,
                    timeSlot=current_act.startTime if current_act else None,
                    currentLabel=current_act.place.name if current_act else remove_place_id,
                    suggestedLabel="Removed from schedule",
                    reason=instruction,
                ).model_dump()
            )
        else:
            changes.append(
                ProposalChangeItem(
                    dayNumber=day_num,
                    currentLabel=f"Current Day {day_num} / {active_itinerary.travelPace if active_itinerary else 'current'} schedule",
                    suggestedLabel=f"Revised ({revision_type})",
                    reason=instruction,
                ).model_dump()
            )

        return {
            "scope": revision_type,
            "targetDayNumber": affected_day,
            "removePlaceId": remove_place_id,
            "replacePlaceId": replace_place_id,
            "replacementPlaceId": replacement_place_id,
            "newTravelPace": new_travel_pace,
            "instruction": instruction,
            "summary": instruction,
            "changes": changes,
            "warnings": [],
        }

    def persist_proposal(
        self,
        db_client: Any,
        user_id: str,
        conversation_id: str,
        proposal_type: str,
        proposal_payload: Dict[str, Any],
        active_itinerary: Optional[GeneratedItinerary],
    ) -> AssistantProposalSummary:
        version_hash = compute_itinerary_version_hash(active_itinerary)
        expires_at = (
            datetime.now(timezone.utc) + timedelta(minutes=PROPOSAL_TTL_MINUTES)
        ).isoformat()

        row_id = str(uuid.uuid4())
        if db_client is not None:
            resp = (
                db_client.table("travel_assistant_proposals")
                .insert(
                    {
                        "id": row_id,
                        "user_id": user_id,
                        "conversation_id": conversation_id,
                        "proposal_type": proposal_type,
                        "proposal_payload": proposal_payload,
                        "itinerary_version_hash": version_hash,
                        "status": "pending",
                        "expires_at": expires_at,
                    }
                )
                .execute()
            )
            if resp.data:
                row_id = resp.data[0]["id"]

        return AssistantProposalSummary(
            proposalId=row_id,
            proposalType=proposal_type,
            status="pending",
            itineraryVersionHash=version_hash,
            expiresAt=expires_at,
            summary=proposal_payload.get("summary", "Proposed itinerary update"),
            changes=[
                ProposalChangeItem(**c) for c in proposal_payload.get("changes", [])
            ],
            warnings=proposal_payload.get("warnings", []),
        )

    async def apply_proposal(
        self,
        db_client: Any,
        user_id: str,
        proposal_id: str,
        active_itinerary: GeneratedItinerary,
        trip_brief: TripBriefRequest,
    ) -> ApplyProposalResponse:
        if db_client is None:
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail="Database service is not configured.",
            )

        resp = (
            db_client.table("travel_assistant_proposals")
            .select("*")
            .eq("id", proposal_id)
            .eq("user_id", user_id)
            .maybe_single()
            .execute()
        )
        record = resp.data
        if not record:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Proposal not found or access denied.",
            )

        if record["status"] != "pending":
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=f"Proposal cannot be applied because its status is '{record['status']}'.",
            )

        expires_dt = datetime.fromisoformat(record["expires_at"].replace("Z", "+00:00"))
        if datetime.now(timezone.utc) > expires_dt:
            db_client.table("travel_assistant_proposals").update(
                {"status": "expired"}
            ).eq("id", proposal_id).execute()
            raise HTTPException(
                status_code=status.HTTP_410_GONE,
                detail="This proposal has expired. Ask VEYRA AI for a fresh suggestion.",
            )

        current_hash = compute_itinerary_version_hash(active_itinerary)
        if current_hash != record["itinerary_version_hash"]:
            db_client.table("travel_assistant_proposals").update(
                {"status": "rejected"}
            ).eq("id", proposal_id).execute()
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Your itinerary changed after this proposal was created. Please ask VEYRA AI for an updated suggestion.",
            )

        if self.reviser is None:
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Itinerary reviser is unavailable.",
            )

        payload = record["proposal_payload"]
        brief_copy = trip_brief.model_copy(deep=True)
        if payload.get("newTravelPace"):
            brief_copy.travelPace = payload["newTravelPace"]

        revise_req = ItineraryReviseRequest(
            existingItinerary=active_itinerary,
            tripBrief=brief_copy,
            scope=payload.get("scope", "day"),
            targetDayNumber=payload.get("targetDayNumber"),
            removePlaceId=payload.get("removePlaceId"),
            replacePlaceId=payload.get("replacePlaceId"),
            replacementPlaceId=payload.get("replacementPlaceId"),
            instruction=payload.get("instruction"),
        )
        updated_itinerary = await self.reviser.revise(revise_req)

        now_iso = datetime.now(timezone.utc).isoformat()
        db_client.table("travel_assistant_proposals").update(
            {"status": "applied", "applied_at": now_iso}
        ).eq("id", proposal_id).eq("user_id", user_id).execute()

        summary = AssistantProposalSummary(
            proposalId=proposal_id,
            proposalType=record["proposal_type"],
            status="applied",
            itineraryVersionHash=record["itinerary_version_hash"],
            expiresAt=record["expires_at"],
            summary=payload.get("summary", "Applied update"),
            changes=[ProposalChangeItem(**c) for c in payload.get("changes", [])],
            warnings=updated_itinerary.warnings,
        )
        return ApplyProposalResponse(
            proposal=summary,
            updatedItinerary=updated_itinerary,
        )

    def discard_proposal(
        self,
        db_client: Any,
        user_id: str,
        proposal_id: str,
    ) -> AssistantProposalSummary:
        if db_client is None:
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail="Database service is not configured.",
            )

        resp = (
            db_client.table("travel_assistant_proposals")
            .select("*")
            .eq("id", proposal_id)
            .eq("user_id", user_id)
            .maybe_single()
            .execute()
        )
        record = resp.data
        if not record:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Proposal not found or access denied.",
            )

        db_client.table("travel_assistant_proposals").update(
            {"status": "discarded"}
        ).eq("id", proposal_id).eq("user_id", user_id).execute()

        payload = record["proposal_payload"]
        return AssistantProposalSummary(
            proposalId=proposal_id,
            proposalType=record["proposal_type"],
            status="discarded",
            itineraryVersionHash=record["itinerary_version_hash"],
            expiresAt=record["expires_at"],
            summary=payload.get("summary", "Discarded proposal"),
            changes=[ProposalChangeItem(**c) for c in payload.get("changes", [])],
            warnings=payload.get("warnings", []),
        )
