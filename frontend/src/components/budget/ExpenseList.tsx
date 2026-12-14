import React from 'react';
import { Trash2 } from 'lucide-react';
import type { ExpenseItem } from '../../types/budget';

interface ExpenseListProps {
  expenses: ExpenseItem[];
  onDelete: (id: string) => void;
}

export const ExpenseList: React.FC<ExpenseListProps> = ({
  expenses,
  onDelete,
}) => {
  if (expenses.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-[#E8E6DF] bg-white p-8 text-center text-xs text-[#777A72]">
        No expenses recorded in this session yet.
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-[#E8E6DF] bg-white shadow-xs">
      <div className="divide-y divide-[#E8E6DF]">
        {expenses.map((item) => (
          <div
            key={item.id}
            className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-xs"
          >
            <div>
              <p className="font-semibold text-[#20231F]">{item.title}</p>
              <p className="text-[#777A72]">
                {item.category} · {item.expenseDate} · Paid by {item.payer}
                {item.notes ? ` · ${item.notes}` : ''}
              </p>
            </div>

            <div className="flex items-center gap-3">
              <span className="font-semibold text-[#20231F]">
                {Number(item.amount).toLocaleString()} {item.currency}
              </span>
              <button
                type="button"
                onClick={() => onDelete(item.id)}
                aria-label={`Delete ${item.title}`}
                className="rounded-full p-1 text-[#777A72] hover:bg-red-50 hover:text-red-600 cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
