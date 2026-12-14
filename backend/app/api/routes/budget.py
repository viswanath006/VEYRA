from typing import Any, Dict
from fastapi import APIRouter, Depends
from app.api.dependencies.auth import get_current_user
from app.schemas.budget import (
    BudgetEstimateRequest,
    BudgetEstimateResponse,
    BudgetOptimizeResponse,
)
from app.schemas.response import ApiResponse
from app.services.budget import (
    get_budget_calculator,
    get_budget_optimizer,
    get_budget_validator,
)
from app.services.budget.budget_calculator import BudgetCalculator
from app.services.budget.budget_optimizer import BudgetOptimizer
from app.services.budget.budget_validator import BudgetValidator

router = APIRouter(prefix="/budget", tags=["Budget"])


@router.post("/estimate", response_model=ApiResponse[BudgetEstimateResponse])
async def estimate_budget(
    payload: BudgetEstimateRequest,
    _: Dict[str, Any] = Depends(get_current_user),
    calculator: BudgetCalculator = Depends(get_budget_calculator),
    validator: BudgetValidator = Depends(get_budget_validator),
) -> ApiResponse[BudgetEstimateResponse]:
    validator.validate_currency(payload.currency)
    estimate = calculator.calculate(payload)
    return ApiResponse(message="Trip budget estimated successfully", data=estimate)


@router.post("/optimize", response_model=ApiResponse[BudgetOptimizeResponse])
async def optimize_budget(
    payload: BudgetEstimateRequest,
    _: Dict[str, Any] = Depends(get_current_user),
    calculator: BudgetCalculator = Depends(get_budget_calculator),
    optimizer: BudgetOptimizer = Depends(get_budget_optimizer),
    validator: BudgetValidator = Depends(get_budget_validator),
) -> ApiResponse[BudgetOptimizeResponse]:
    validator.validate_currency(payload.currency)
    estimate = calculator.calculate(payload)
    optimization = optimizer.optimize(estimate)
    return ApiResponse(message="Budget optimization generated", data=optimization)


@router.post("/update", response_model=ApiResponse[BudgetEstimateResponse])
async def update_budget(
    payload: BudgetEstimateRequest,
    _: Dict[str, Any] = Depends(get_current_user),
    calculator: BudgetCalculator = Depends(get_budget_calculator),
    validator: BudgetValidator = Depends(get_budget_validator),
) -> ApiResponse[BudgetEstimateResponse]:
    validator.validate_currency(payload.currency)
    estimate = calculator.calculate(payload)
    return ApiResponse(message="Budget assumptions updated", data=estimate)
