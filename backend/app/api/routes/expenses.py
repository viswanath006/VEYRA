from typing import Any, Dict, List
from fastapi import APIRouter, Depends, status
from app.api.dependencies.auth import get_current_user
from app.schemas.budget import (
    ExpenseCreateRequest,
    ExpenseItem,
    ExpenseSplitRequest,
    ExpenseSplitResponse,
    ExpenseUpdateRequest,
)
from app.schemas.response import ApiResponse
from app.services.budget import get_budget_validator, get_expense_manager
from app.services.budget.budget_validator import BudgetValidator
from app.services.budget.expense_manager import ExpenseManager

router = APIRouter(prefix="/expenses", tags=["Expenses"])


@router.post("", response_model=ApiResponse[ExpenseItem], status_code=status.HTTP_201_CREATED)
async def create_expense(
    payload: ExpenseCreateRequest,
    current_user: Dict[str, Any] = Depends(get_current_user),
    manager: ExpenseManager = Depends(get_expense_manager),
    validator: BudgetValidator = Depends(get_budget_validator),
) -> ApiResponse[ExpenseItem]:
    validator.validate_currency(payload.currency)
    item = manager.add_expense(current_user["id"], payload)
    return ApiResponse(message="Expense recorded", data=item)


@router.get("", response_model=ApiResponse[List[ExpenseItem]])
async def list_expenses(
    current_user: Dict[str, Any] = Depends(get_current_user),
    manager: ExpenseManager = Depends(get_expense_manager),
) -> ApiResponse[List[ExpenseItem]]:
    items = manager.list_expenses(current_user["id"])
    return ApiResponse(message="Expenses retrieved", data=items)


@router.put("/{expense_id}", response_model=ApiResponse[ExpenseItem])
async def update_expense(
    expense_id: str,
    payload: ExpenseUpdateRequest,
    current_user: Dict[str, Any] = Depends(get_current_user),
    manager: ExpenseManager = Depends(get_expense_manager),
) -> ApiResponse[ExpenseItem]:
    item = manager.update_expense(current_user["id"], expense_id, payload)
    return ApiResponse(message="Expense updated", data=item)


@router.delete("/{expense_id}", response_model=ApiResponse[dict])
async def delete_expense(
    expense_id: str,
    current_user: Dict[str, Any] = Depends(get_current_user),
    manager: ExpenseManager = Depends(get_expense_manager),
) -> ApiResponse[dict]:
    manager.delete_expense(current_user["id"], expense_id)
    return ApiResponse(
        message="Expense deleted",
        data={"id": expense_id, "deleted": True},
    )


@router.post("/split", response_model=ApiResponse[ExpenseSplitResponse])
async def split_expense(
    payload: ExpenseSplitRequest,
    _: Dict[str, Any] = Depends(get_current_user),
    manager: ExpenseManager = Depends(get_expense_manager),
    validator: BudgetValidator = Depends(get_budget_validator),
) -> ApiResponse[ExpenseSplitResponse]:
    validator.validate_currency(payload.currency)
    result = manager.split_expense(payload)
    return ApiResponse(message="Group expense split calculated", data=result)
