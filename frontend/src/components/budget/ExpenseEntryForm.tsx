import React, { useState } from 'react';
import { Plus } from 'lucide-react';
import type { ExpenseCategory } from '../../types/budget';
import { Button } from '../common/Button';

interface ExpenseEntryFormProps {
  currency: string;
  onAdd: (payload: {
    title: string;
    category: ExpenseCategory;
    amount: number;
    currency: string;
    expenseDate: string;
    payer: string;
    notes?: string;
  }) => Promise<void>;
}

const CATEGORIES: ExpenseCategory[] = [
  'Transport',
  'Accommodation',
  'Food',
  'Sightseeing',
  'Shopping',
  'Other',
];

export const ExpenseEntryForm: React.FC<ExpenseEntryFormProps> = ({
  currency,
  onAdd,
}) => {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<ExpenseCategory>('Food');
  const [amount, setAmount] = useState('');
  const [expenseDate, setExpenseDate] = useState(
    new Date().toISOString().slice(0, 10)
  );
  const [payer, setPayer] = useState('Me');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(amount);
    if (!title.trim() || !payer.trim() || !(num > 0) || saving) return;

    setSaving(true);
    try {
      await onAdd({
        title: title.trim(),
        category,
        amount: num,
        currency,
        expenseDate,
        payer: payer.trim(),
        notes: notes.trim() || undefined,
      });
      setTitle('');
      setAmount('');
      setNotes('');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl border border-[#E8E6DF] bg-white p-5 shadow-xs space-y-4"
    >
      <h3 className="font-serif text-lg font-semibold text-[#20231F]">
        Record Actual Expense
      </h3>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <input
          type="text"
          required
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Expense title (e.g. Dinner)"
          className="rounded-xl border border-[#E8E6DF] bg-[#FAF9F6] px-3 py-2 text-xs text-[#20231F] focus:border-[#8B9B78] focus:bg-white focus:outline-none"
        />

        <select
          value={category}
          onChange={(e) => setCategory(e.target.value as ExpenseCategory)}
          className="rounded-xl border border-[#E8E6DF] bg-[#FAF9F6] px-3 py-2 text-xs text-[#20231F] focus:border-[#8B9B78] focus:bg-white focus:outline-none"
        >
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>

        <input
          type="number"
          min="0.01"
          step="0.01"
          required
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          placeholder={`Amount (${currency})`}
          className="rounded-xl border border-[#E8E6DF] bg-[#FAF9F6] px-3 py-2 text-xs text-[#20231F] focus:border-[#8B9B78] focus:bg-white focus:outline-none"
        />

        <input
          type="date"
          required
          value={expenseDate}
          onChange={(e) => setExpenseDate(e.target.value)}
          className="rounded-xl border border-[#E8E6DF] bg-[#FAF9F6] px-3 py-2 text-xs text-[#20231F] focus:border-[#8B9B78] focus:bg-white focus:outline-none"
        />

        <input
          type="text"
          required
          value={payer}
          onChange={(e) => setPayer(e.target.value)}
          placeholder="Paid by"
          className="rounded-xl border border-[#E8E6DF] bg-[#FAF9F6] px-3 py-2 text-xs text-[#20231F] focus:border-[#8B9B78] focus:bg-white focus:outline-none"
        />

        <input
          type="text"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Notes (optional)"
          className="rounded-xl border border-[#E8E6DF] bg-[#FAF9F6] px-3 py-2 text-xs text-[#20231F] focus:border-[#8B9B78] focus:bg-white focus:outline-none"
        />
      </div>

      <Button type="submit" variant="primary" size="sm" disabled={saving}>
        <Plus className="h-3.5 w-3.5" />
        {saving ? 'Recording...' : 'Add Expense'}
      </Button>
    </form>
  );
};
