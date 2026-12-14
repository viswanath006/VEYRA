from decimal import Decimal
from typing import List, Literal, Optional
from pydantic import BaseModel, Field, field_validator

CostSourceType = Literal[
    "verified_provider_quote",
    "user_entered",
    "calculated_estimate",
    "unknown",
]

BudgetCategory = Literal[
    "intercity_transport",
    "local_transport",
    "accommodation",
    "food",
    "attractions",
    "miscellaneous",
]


class CostRecord(BaseModel):
    amount: Optional[Decimal] = Field(None, ge=0)
    currency: str = Field("INR", min_length=3, max_length=3)
    category: BudgetCategory
    label: str
    source_type: CostSourceType
    provider: Optional[str] = None
    quoted_at: Optional[str] = None
    valid_until: Optional[str] = None
    estimate_method: Optional[str] = None
    assumptions: List[str] = Field(default_factory=list)
    verification_status: Literal["verified", "user_provided", "estimated", "unverified"]


class CarFuelInput(BaseModel):
    fuelType: str = "Petrol"
    distanceKm: Decimal = Field(..., ge=0)
    roundTrip: bool = True
    extraLocalKm: Decimal = Field(Decimal("0"), ge=0)
    vehicleMileageKmPerLitre: Decimal = Field(..., gt=0)
    fuelPricePerLitre: Optional[Decimal] = Field(None, gt=0)
    tollsTotal: Optional[Decimal] = Field(None, ge=0)


class AccommodationInput(BaseModel):
    hotelName: Optional[str] = None
    nights: int = Field(..., ge=0, le=60)
    rooms: int = Field(1, ge=1, le=20)
    guests: int = Field(2, ge=1, le=40)
    nightlyPrice: Optional[Decimal] = Field(None, ge=0)
    taxesAndFees: Optional[Decimal] = Field(None, ge=0)
    sourceType: Literal["verified_provider_quote", "user_entered"] = "user_entered"


class BudgetEstimateRequest(BaseModel):
    currency: str = Field("INR", min_length=3, max_length=3)
    targetBudget: Optional[Decimal] = Field(None, ge=0)
    travellers: int = Field(2, ge=1, le=20)
    durationDays: int = Field(3, ge=1, le=30)
    intercityMode: Literal["car", "bus", "train", "flight"] = "train"
    intercityFareTotal: Optional[Decimal] = Field(None, ge=0)
    intercityFareSource: Literal["verified_provider_quote", "user_entered"] = "user_entered"
    carFuel: Optional[CarFuelInput] = None
    localTransportTotal: Optional[Decimal] = Field(None, ge=0)
    accommodation: Optional[AccommodationInput] = None
    dailyFoodPerPerson: Optional[Decimal] = Field(None, ge=0)
    attractionsTotal: Optional[Decimal] = Field(None, ge=0)
    miscellaneousTotal: Optional[Decimal] = Field(None, ge=0)

    @field_validator("currency")
    @classmethod
    def normalize_currency(cls, v: str) -> str:
        return v.strip().upper()


class BudgetEstimateResponse(BaseModel):
    currency: str
    targetBudget: Optional[Decimal] = None
    totalKnownEstimate: Decimal
    perPersonEstimate: Decimal
    dailyAverageEstimate: Decimal
    remainingBudget: Optional[Decimal] = None
    isOverBudget: bool = False
    isBudgetComplete: bool = True
    unknownCategories: List[BudgetCategory] = Field(default_factory=list)
    records: List[CostRecord] = Field(default_factory=list)
    warnings: List[str] = Field(default_factory=list)


class BudgetRecommendation(BaseModel):
    title: str
    category: BudgetCategory
    explanation: str
    estimatedSavings: Optional[Decimal] = None
    currency: str
    isVerifiedSaving: bool = False


class BudgetOptimizeResponse(BaseModel):
    currency: str
    highestCostCategory: Optional[BudgetCategory] = None
    recommendations: List[BudgetRecommendation] = Field(default_factory=list)


ExpenseCategory = Literal[
    "Transport",
    "Accommodation",
    "Food",
    "Sightseeing",
    "Shopping",
    "Other",
]


class ExpenseCreateRequest(BaseModel):
    title: str = Field(..., min_length=1, max_length=120)
    category: ExpenseCategory
    amount: Decimal = Field(..., gt=0)
    currency: str = Field("INR", min_length=3, max_length=3)
    expenseDate: str
    payer: str = Field(..., min_length=1, max_length=80)
    notes: Optional[str] = Field(None, max_length=240)


class ExpenseUpdateRequest(BaseModel):
    title: Optional[str] = Field(None, min_length=1, max_length=120)
    category: Optional[ExpenseCategory] = None
    amount: Optional[Decimal] = Field(None, gt=0)
    expenseDate: Optional[str] = None
    payer: Optional[str] = Field(None, min_length=1, max_length=80)
    notes: Optional[str] = Field(None, max_length=240)


class ExpenseItem(BaseModel):
    id: str
    title: str
    category: ExpenseCategory
    amount: Decimal
    currency: str
    expenseDate: str
    payer: str
    notes: Optional[str] = None
    createdAt: str


class SplitParticipantInput(BaseModel):
    name: str = Field(..., min_length=1, max_length=80)
    paidAmount: Decimal = Field(Decimal("0"), ge=0)
    customPercentage: Optional[Decimal] = Field(None, ge=0, le=100)
    customFixedAmount: Optional[Decimal] = Field(None, ge=0)


class ExpenseSplitRequest(BaseModel):
    totalAmount: Decimal = Field(..., gt=0)
    currency: str = Field("INR", min_length=3, max_length=3)
    splitMethod: Literal["equal", "percentage", "fixed"] = "equal"
    participants: List[SplitParticipantInput] = Field(..., min_length=2, max_length=20)


class ParticipantBalance(BaseModel):
    name: str
    paidAmount: Decimal
    shareAmount: Decimal
    netBalance: Decimal  # positive = owed money, negative = owes money


class SettlementInstruction(BaseModel):
    fromPerson: str
    toPerson: str
    amount: Decimal
    currency: str


class ExpenseSplitResponse(BaseModel):
    currency: str
    totalAmount: Decimal
    splitMethod: str
    balances: List[ParticipantBalance]
    settlements: List[SettlementInstruction]
