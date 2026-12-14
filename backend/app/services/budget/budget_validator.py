from fastapi import HTTPException, status
from app.services.budget.cost_providers import SUPPORTED_CURRENCIES


class BudgetValidator:
    """Validates currency codes and financial constraints."""

    def validate_currency(self, currency: str) -> str:
        norm = currency.strip().upper()
        if norm not in SUPPORTED_CURRENCIES:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Unsupported currency '{norm}'. Supported: {', '.join(sorted(SUPPORTED_CURRENCIES))}.",
            )
        return norm
