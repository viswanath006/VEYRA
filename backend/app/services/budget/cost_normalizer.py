from datetime import datetime, timezone
from decimal import Decimal, ROUND_HALF_UP
from typing import List, Optional
from app.schemas.budget import BudgetCategory, CostRecord, CostSourceType


def round_money(value: Decimal) -> Decimal:
    return value.quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)


def build_cost_record(
    category: BudgetCategory,
    label: str,
    currency: str,
    source_type: CostSourceType,
    amount: Optional[Decimal] = None,
    provider: Optional[str] = None,
    estimate_method: Optional[str] = None,
    assumptions: Optional[List[str]] = None,
) -> CostRecord:
    if amount is not None and amount < Decimal("0"):
        raise ValueError(f"Negative amount is not allowed for {category}.")

    verification_map = {
        "verified_provider_quote": "verified",
        "user_entered": "user_provided",
        "calculated_estimate": "estimated",
        "unknown": "unverified",
    }

    return CostRecord(
        amount=round_money(amount) if amount is not None else None,
        currency=currency.upper(),
        category=category,
        label=label,
        source_type=source_type,
        provider=provider,
        quoted_at=datetime.now(timezone.utc).isoformat() if amount is not None else None,
        estimate_method=estimate_method,
        assumptions=assumptions or [],
        verification_status=verification_map[source_type],  # type: ignore[arg-type]
    )
