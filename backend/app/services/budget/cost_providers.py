from abc import ABC, abstractmethod
from decimal import Decimal
from typing import Optional
from fastapi import HTTPException, status

SUPPORTED_CURRENCIES = {"INR", "USD", "EUR", "GBP", "JPY", "AUD", "CAD", "SGD"}


class CurrencyConversionError(HTTPException):
    def __init__(self, detail: str):
        super().__init__(status_code=status.HTTP_400_BAD_REQUEST, detail=detail)


class CurrencyConversionProvider(ABC):
    """Abstract interface for future live FX conversion integration (no hardcoded rates)."""

    @abstractmethod
    async def convert(
        self, amount: Decimal, from_currency: str, to_currency: str
    ) -> Decimal:
        ...


class NoOpCurrencyProvider(CurrencyConversionProvider):
    """Rejects mixed currencies when no live FX provider is configured."""

    async def convert(
        self, amount: Decimal, from_currency: str, to_currency: str
    ) -> Decimal:
        src = from_currency.strip().upper()
        dst = to_currency.strip().upper()
        if src == dst:
            return amount
        raise CurrencyConversionError(
            f"Cannot mix currencies ({src} and {dst}) without a configured live currency conversion provider."
        )


class AccommodationPriceProvider(ABC):
    """Adapter interface for future hotel search and verified price quotes."""

    @abstractmethod
    async def get_quote(
        self, hotel_name: str, check_in: str, check_out: str, rooms: int, guests: int
    ) -> Optional[Decimal]:
        ...


class FuelPriceProvider(ABC):
    """Adapter interface for future verified regional fuel price lookups."""

    @abstractmethod
    async def get_fuel_price(self, fuel_type: str, region: str) -> Optional[Decimal]:
        ...
