import { protectedApiClient } from './api';
import type { ApiResponse } from '../types';
import type {
  BudgetEstimateRequest,
  BudgetEstimateResponse,
  BudgetOptimizeResponse,
  ExpenseCategory,
  ExpenseItem,
  ExpenseSplitRequest,
  ExpenseSplitResponse,
} from '../types/budget';

export const budgetService = {
  async estimate(payload: BudgetEstimateRequest): Promise<BudgetEstimateResponse> {
    const resp = await protectedApiClient.post<ApiResponse<BudgetEstimateResponse>>(
      '/budget/estimate',
      payload
    );
    return resp.data.data;
  },

  async optimize(payload: BudgetEstimateRequest): Promise<BudgetOptimizeResponse> {
    const resp = await protectedApiClient.post<ApiResponse<BudgetOptimizeResponse>>(
      '/budget/optimize',
      payload
    );
    return resp.data.data;
  },

  async listExpenses(): Promise<ExpenseItem[]> {
    const resp = await protectedApiClient.get<ApiResponse<ExpenseItem[]>>(
      '/expenses'
    );
    return resp.data.data || [];
  },

  async createExpense(payload: {
    title: string;
    category: ExpenseCategory;
    amount: number;
    currency: string;
    expenseDate: string;
    payer: string;
    notes?: string;
  }): Promise<ExpenseItem> {
    const resp = await protectedApiClient.post<ApiResponse<ExpenseItem>>(
      '/expenses',
      payload
    );
    return resp.data.data;
  },

  async deleteExpense(expenseId: string): Promise<void> {
    await protectedApiClient.delete(`/expenses/${encodeURIComponent(expenseId)}`);
  },

  async splitExpense(payload: ExpenseSplitRequest): Promise<ExpenseSplitResponse> {
    const resp = await protectedApiClient.post<ApiResponse<ExpenseSplitResponse>>(
      '/expenses/split',
      payload
    );
    return resp.data.data;
  },
};
