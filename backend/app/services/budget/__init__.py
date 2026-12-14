from app.services.budget.budget_calculator import BudgetCalculator
from app.services.budget.budget_optimizer import BudgetOptimizer
from app.services.budget.budget_validator import BudgetValidator
from app.services.budget.expense_manager import ExpenseManager


def get_budget_calculator() -> BudgetCalculator:
    return BudgetCalculator()


def get_budget_optimizer() -> BudgetOptimizer:
    return BudgetOptimizer()


def get_budget_validator() -> BudgetValidator:
    return BudgetValidator()


def get_expense_manager() -> ExpenseManager:
    return ExpenseManager()
