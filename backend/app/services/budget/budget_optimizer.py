from decimal import Decimal
from typing import List
from app.schemas.budget import (
    BudgetEstimateResponse,
    BudgetOptimizeResponse,
    BudgetRecommendation,
)


class BudgetOptimizer:
    """Deterministic budget optimizer that never fabricates unverified savings."""

    def optimize(self, estimate: BudgetEstimateResponse) -> BudgetOptimizeResponse:
        recommendations: List[BudgetRecommendation] = []
        known_records = [r for r in estimate.records if r.amount is not None and r.amount > Decimal("0")]
        known_records.sort(key=lambda r: r.amount or Decimal("0"), reverse=True)

        highest_cat = known_records[0].category if known_records else None

        if estimate.unknownCategories:
            recommendations.append(
                BudgetRecommendation(
                    title="Complete missing expense categories",
                    category=estimate.unknownCategories[0],
                    explanation=(
                        f"Pricing is unknown for {', '.join(estimate.unknownCategories)}. "
                        "Enter estimates or verified quotes to unlock accurate savings analysis."
                    ),
                    estimatedSavings=None,
                    currency=estimate.currency,
                    isVerifiedSaving=False,
                )
            )

        if highest_cat == "accommodation":
            recommendations.append(
                BudgetRecommendation(
                    title="Review accommodation nightly rate or room sharing",
                    category="accommodation",
                    explanation=(
                        "Accommodation is currently your largest known expense. Comparing alternative "
                        "stays or adjusting room count may lower total spend."
                    ),
                    estimatedSavings=None,
                    currency=estimate.currency,
                    isVerifiedSaving=False,
                )
            )
        elif highest_cat == "intercity_transport":
            recommendations.append(
                BudgetRecommendation(
                    title="Compare intercity transport modes",
                    category="intercity_transport",
                    explanation=(
                        "Intercity transport is your largest known expense. Check train or bus routes "
                        "against driving/flight options in Plan a Trip."
                    ),
                    estimatedSavings=None,
                    currency=estimate.currency,
                    isVerifiedSaving=False,
                )
            )

        if estimate.isOverBudget and estimate.remainingBudget is not None:
            overage = abs(estimate.remainingBudget)
            recommendations.append(
                BudgetRecommendation(
                    title="Trim discretionary categories to meet target budget",
                    category="miscellaneous",
                    explanation=(
                        f"Known estimates exceed your target budget by {overage} {estimate.currency}. "
                        "Consider reducing optional shopping, daily food allowance, or paid activities."
                    ),
                    estimatedSavings=None,
                    currency=estimate.currency,
                    isVerifiedSaving=False,
                )
            )

        return BudgetOptimizeResponse(
            currency=estimate.currency,
            highestCostCategory=highest_cat,
            recommendations=recommendations,
        )
