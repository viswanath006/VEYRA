from typing import Any, Dict, Set
from pydantic import ValidationError
from app.services.ai.ai_provider import AIOutputValidationError
from app.services.ai.itinerary_schema import AIItineraryProposal


def parse_and_validate_proposal(
    raw_payload: Dict[str, Any],
    allowed_place_ids: Set[str],
    expected_days: int,
) -> AIItineraryProposal:
    """
    Validate raw structured AI JSON against AIItineraryProposal and verify
    that all referenced place_ids exist and are not duplicated.
    """
    try:
        proposal = AIItineraryProposal.model_validate(raw_payload)
    except ValidationError as exc:
        raise AIOutputValidationError(
            f"AI response did not match the required itinerary schema: {exc.error_count()} validation error(s)."
        ) from exc

    if len(proposal.days) != expected_days:
        raise AIOutputValidationError(
            f"Expected {expected_days} day(s) in AI proposal, but received {len(proposal.days)}."
        )

    seen_place_ids: Set[str] = set()
    for day in proposal.days:
        for act in day.activities:
            if act.place_id not in allowed_place_ids:
                raise AIOutputValidationError(
                    f"AI referenced an unverified or unknown place_id: {act.place_id}"
                )
            if act.place_id in seen_place_ids:
                raise AIOutputValidationError(
                    f"AI proposed duplicate attraction place_id: {act.place_id}"
                )
            seen_place_ids.add(act.place_id)

    return proposal
