from typing import Any, Dict, List
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from app.api.dependencies.auth import get_current_user
from app.database.supabase_client import get_supabase_client
from app.schemas.response import ApiResponse
from app.schemas.trips import (
    TripExpenseCreate,
    TripExpenseRecord,
    TripExpenseUpdate,
)
from app.services.budget.cost_normalizer import round_money
from app.services.trips.trip_access import verify_trip_owner
from app.services.trips.trip_validation import validate_trip_currency

router = APIRouter(prefix="/trips/{trip_id}/expenses", tags=["Trip Expenses"])
bearer_scheme = HTTPBearer(auto_error=False)


def _get_authed_supabase(credentials: HTTPAuthorizationCredentials | None):
    client = get_supabase_client()
    if client is None:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Database service is not configured.",
        )
    if credentials and credentials.credentials:
        client.postgrest.auth(credentials.credentials)
    return client


@router.get("", response_model=ApiResponse[List[TripExpenseRecord]])
async def list_trip_expenses(
    trip_id: str,
    current_user: Dict[str, Any] = Depends(get_current_user),
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
) -> ApiResponse[List[TripExpenseRecord]]:
    db = _get_authed_supabase(credentials)
    verify_trip_owner(db, current_user["id"], trip_id)
    resp = (
        db.table("trip_expenses")
        .select("*")
        .eq("trip_id", trip_id)
        .order("expense_date", desc=True)
        .execute()
    )
    return ApiResponse(
        message="Trip expenses retrieved",
        data=[TripExpenseRecord(**r) for r in (resp.data or [])],
    )


@router.post("", response_model=ApiResponse[TripExpenseRecord], status_code=status.HTTP_201_CREATED)
async def add_trip_expense(
    trip_id: str,
    payload: TripExpenseCreate,
    current_user: Dict[str, Any] = Depends(get_current_user),
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
) -> ApiResponse[TripExpenseRecord]:
    db = _get_authed_supabase(credentials)
    trip = verify_trip_owner(db, current_user["id"], trip_id)
    curr = validate_trip_currency(payload.currency)
    if curr != trip["budget_currency"]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Expense currency ({curr}) must match trip currency ({trip['budget_currency']}).",
        )

    resp = (
        db.table("trip_expenses")
        .insert(
            {
                "trip_id": trip_id,
                "title": payload.title.strip(),
                "category": payload.category,
                "amount": float(round_money(payload.amount)),
                "currency": curr,
                "expense_date": payload.expense_date.isoformat(),
                "payer_label": payload.payer_label.strip(),
                "notes": payload.notes.strip(),
                "source_type": "user_entered",
                "created_by": current_user["id"],
            }
        )
        .execute()
    )
    return ApiResponse(message="Trip expense added", data=TripExpenseRecord(**resp.data[0]))


@router.patch("/{expense_id}", response_model=ApiResponse[TripExpenseRecord])
async def update_trip_expense(
    trip_id: str,
    expense_id: str,
    payload: TripExpenseUpdate,
    current_user: Dict[str, Any] = Depends(get_current_user),
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
) -> ApiResponse[TripExpenseRecord]:
    db = _get_authed_supabase(credentials)
    verify_trip_owner(db, current_user["id"], trip_id)
    updates = payload.model_dump(exclude_none=True)
    if "amount" in updates:
        updates["amount"] = float(round_money(updates["amount"]))
    if "expense_date" in updates:
        updates["expense_date"] = updates["expense_date"].isoformat()

    resp = (
        db.table("trip_expenses")
        .update(updates)
        .eq("id", expense_id)
        .eq("trip_id", trip_id)
        .execute()
    )
    if not resp.data:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Expense not found.")
    return ApiResponse(message="Trip expense updated", data=TripExpenseRecord(**resp.data[0]))


@router.delete("/{expense_id}", response_model=ApiResponse[dict])
async def delete_trip_expense(
    trip_id: str,
    expense_id: str,
    current_user: Dict[str, Any] = Depends(get_current_user),
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
) -> ApiResponse[dict]:
    db = _get_authed_supabase(credentials)
    verify_trip_owner(db, current_user["id"], trip_id)
    db.table("trip_expenses").delete().eq("id", expense_id).eq("trip_id", trip_id).execute()
    return ApiResponse(message="Trip expense deleted", data={"id": expense_id, "deleted": True})
