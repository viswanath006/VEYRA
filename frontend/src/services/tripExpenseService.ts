import { protectedApiClient } from './api';
import type { ApiResponse } from '../types';
import type { TripExpenseRecord } from '../types/trips';

export const tripExpenseService = {
  async list(tripId: string): Promise<TripExpenseRecord[]> {
    const resp = await protectedApiClient.get<ApiResponse<TripExpenseRecord[]>>(
      `/trips/${encodeURIComponent(tripId)}/expenses`
    );
    return resp.data.data || [];
  },

  async add(
    tripId: string,
    payload: {
      title: string;
      category: string;
      amount: number;
      currency: string;
      expense_date: string;
      payer_label: string;
      notes?: string;
    }
  ): Promise<TripExpenseRecord> {
    const resp = await protectedApiClient.post<ApiResponse<TripExpenseRecord>>(
      `/trips/${encodeURIComponent(tripId)}/expenses`,
      payload
    );
    return resp.data.data;
  },

  async remove(tripId: string, expenseId: string): Promise<void> {
    await protectedApiClient.delete(
      `/trips/${encodeURIComponent(tripId)}/expenses/${encodeURIComponent(expenseId)}`
    );
  },
};
