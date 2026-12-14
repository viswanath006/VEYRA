import { useCallback, useState } from 'react';
import toast from 'react-hot-toast';
import { tripExpenseService } from '../services/tripExpenseService';
import type { TripExpenseRecord } from '../types/trips';

export function useTripExpenses(
  tripId: string,
  initial: TripExpenseRecord[] = []
) {
  const [expenses, setExpenses] = useState<TripExpenseRecord[]>(initial);

  const addExpense = useCallback(
    async (payload: {
      title: string;
      category: string;
      amount: number;
      currency: string;
      expense_date: string;
      payer_label: string;
      notes?: string;
    }) => {
      const created = await tripExpenseService.add(tripId, payload);
      setExpenses((prev) => [created, ...prev]);
      toast.success('Expense saved to trip.');
    },
    [tripId]
  );

  const deleteExpense = useCallback(
    async (expenseId: string) => {
      await tripExpenseService.remove(tripId, expenseId);
      setExpenses((prev) => prev.filter((e) => e.id !== expenseId));
      toast('Expense removed.');
    },
    [tripId]
  );

  return { expenses, setExpenses, addExpense, deleteExpense };
}
