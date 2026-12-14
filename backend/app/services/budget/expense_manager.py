from collections import defaultdict
from datetime import datetime, timezone
from decimal import Decimal
from typing import Dict, List
import uuid
from fastapi import HTTPException, status
from app.schemas.budget import (
    ExpenseCreateRequest,
    ExpenseItem,
    ExpenseSplitRequest,
    ExpenseSplitResponse,
    ExpenseUpdateRequest,
    ParticipantBalance,
    SettlementInstruction,
)
from app.services.budget.cost_normalizer import round_money

_USER_EXPENSES: Dict[str, List[ExpenseItem]] = defaultdict(list)


class ExpenseManager:
    """Session-scoped per-user expense tracker and group expense splitter."""

    def list_expenses(self, user_id: str) -> List[ExpenseItem]:
        return list(_USER_EXPENSES[user_id])

    def add_expense(self, user_id: str, payload: ExpenseCreateRequest) -> ExpenseItem:
        item = ExpenseItem(
            id=str(uuid.uuid4()),
            title=payload.title.strip(),
            category=payload.category,
            amount=round_money(payload.amount),
            currency=payload.currency.strip().upper(),
            expenseDate=payload.expenseDate,
            payer=payload.payer.strip(),
            notes=payload.notes.strip() if payload.notes else None,
            createdAt=datetime.now(timezone.utc).isoformat(),
        )
        _USER_EXPENSES[user_id].append(item)
        return item

    def update_expense(
        self, user_id: str, expense_id: str, payload: ExpenseUpdateRequest
    ) -> ExpenseItem:
        items = _USER_EXPENSES[user_id]
        for idx, item in enumerate(items):
            if item.id == expense_id:
                updated = item.model_copy(
                    update={
                        k: (round_money(v) if k == "amount" and v is not None else v)
                        for k, v in payload.model_dump(exclude_none=True).items()
                    }
                )
                items[idx] = updated
                return updated
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Expense record not found."
        )

    def delete_expense(self, user_id: str, expense_id: str) -> None:
        items = _USER_EXPENSES[user_id]
        for idx, item in enumerate(items):
            if item.id == expense_id:
                items.pop(idx)
                return
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Expense record not found."
        )

    def split_expense(self, req: ExpenseSplitRequest) -> ExpenseSplitResponse:
        total = round_money(req.totalAmount)
        currency = req.currency.strip().upper()
        n = len(req.participants)

        shares: List[Decimal] = []
        if req.splitMethod == "equal":
            base_share = round_money(total / Decimal(n))
            shares = [base_share] * n
            # Adjust rounding remainder on the first participant
            diff = total - sum(shares, Decimal("0.00"))
            shares[0] = round_money(shares[0] + diff)

        elif req.splitMethod == "percentage":
            pct_sum = sum(
                (p.customPercentage or Decimal("0") for p in req.participants),
                Decimal("0"),
            )
            if abs(pct_sum - Decimal("100")) > Decimal("0.01"):
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=f"Custom percentages must total 100% (currently {pct_sum}%).",
                )
            for p in req.participants:
                pct = p.customPercentage or Decimal("0")
                shares.append(round_money(total * pct / Decimal("100")))
            diff = total - sum(shares, Decimal("0.00"))
            shares[0] = round_money(shares[0] + diff)

        elif req.splitMethod == "fixed":
            fixed_sum = sum(
                (p.customFixedAmount or Decimal("0") for p in req.participants),
                Decimal("0.00"),
            )
            if abs(fixed_sum - total) > Decimal("0.01"):
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=f"Custom fixed amounts ({fixed_sum}) must equal total amount ({total}).",
                )
            shares = [
                round_money(p.customFixedAmount or Decimal("0"))
                for p in req.participants
            ]

        balances: List[ParticipantBalance] = []
        debtors: List[List] = []
        creditors: List[List] = []

        for idx, p in enumerate(req.participants):
            paid = round_money(p.paidAmount)
            share = shares[idx]
            net = round_money(paid - share)
            balances.append(
                ParticipantBalance(
                    name=p.name,
                    paidAmount=paid,
                    shareAmount=share,
                    netBalance=net,
                )
            )
            if net < Decimal("-0.01"):
                debtors.append([p.name, abs(net)])
            elif net > Decimal("0.01"):
                creditors.append([p.name, net])

        settlements: List[SettlementInstruction] = []
        d_i, c_i = 0, 0
        while d_i < len(debtors) and c_i < len(creditors):
            debtor_name, owe = debtors[d_i]
            creditor_name, due = creditors[c_i]
            transfer = round_money(min(owe, due))
            if transfer > Decimal("0"):
                settlements.append(
                    SettlementInstruction(
                        fromPerson=debtor_name,
                        toPerson=creditor_name,
                        amount=transfer,
                        currency=currency,
                    )
                )
            debtors[d_i][1] = round_money(owe - transfer)
            creditors[c_i][1] = round_money(due - transfer)
            if debtors[d_i][1] <= Decimal("0.01"):
                d_i += 1
            if creditors[c_i][1] <= Decimal("0.01"):
                c_i += 1

        return ExpenseSplitResponse(
            currency=currency,
            totalAmount=total,
            splitMethod=req.splitMethod,
            balances=balances,
            settlements=settlements,
        )
