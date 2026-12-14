import React, { useState } from 'react';
import { ArrowRight, Users } from 'lucide-react';
import toast from 'react-hot-toast';
import { budgetService } from '../../services/budgetService';
import type { ExpenseSplitResponse } from '../../types/budget';
import { Button } from '../common/Button';

interface GroupExpenseSplitterProps {
  currency: string;
}

export const GroupExpenseSplitter: React.FC<GroupExpenseSplitterProps> = ({
  currency,
}) => {
  const [totalAmount, setTotalAmount] = useState('6000');
  const [splitMethod, setSplitMethod] = useState<'equal' | 'percentage' | 'fixed'>('equal');
  const [participantsText, setParticipantsText] = useState(
    'Elena:3000, Marcus:3000, Priya:0, Sam:0'
  );
  const [result, setResult] = useState<ExpenseSplitResponse | null>(null);
  const [calculating, setCalculating] = useState(false);

  const handleSplit = async (e: React.FormEvent) => {
    e.preventDefault();
    const total = Number(totalAmount);
    if (!(total > 0)) {
      toast.error('Enter a valid total expense amount.');
      return;
    }

    const parts = participantsText
      .split(',')
      .map((entry) => entry.trim())
      .filter(Boolean)
      .map((entry) => {
        const [namePart, valPart, extraPart] = entry.split(':').map((s) => s.trim());
        const paid = Number(valPart || 0);
        const customVal = extraPart !== undefined ? Number(extraPart) : undefined;
        return {
          name: namePart || 'Traveller',
          paidAmount: Number.isNaN(paid) ? 0 : paid,
          customPercentage: splitMethod === 'percentage' ? customVal : undefined,
          customFixedAmount: splitMethod === 'fixed' ? customVal : undefined,
        };
      });

    if (parts.length < 2) {
      toast.error('Enter at least 2 participants (Name:PaidAmount).');
      return;
    }

    setCalculating(true);
    try {
      const res = await budgetService.splitExpense({
        totalAmount: total,
        currency,
        splitMethod,
        participants: parts,
      });
      setResult(res);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to split expense.');
    } finally {
      setCalculating(false);
    }
  };

  return (
    <div className="rounded-2xl border border-[#E8E6DF] bg-white p-6 shadow-xs space-y-4">
      <div className="flex items-center gap-2">
        <Users className="h-5 w-5 text-[#8B9B78]" />
        <h3 className="font-serif text-xl font-semibold text-[#20231F]">
          Group Expense Splitter
        </h3>
      </div>

      <form onSubmit={handleSplit} className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div>
          <label className="mb-1 block text-[11px] text-[#777A72]">
            Total Group Expense ({currency})
          </label>
          <input
            type="number"
            min="1"
            step="0.01"
            value={totalAmount}
            onChange={(e) => setTotalAmount(e.target.value)}
            className="w-full rounded-xl border border-[#E8E6DF] bg-[#FAF9F6] px-3 py-2 text-xs text-[#20231F] focus:border-[#8B9B78] focus:outline-none"
          />
        </div>

        <div>
          <label className="mb-1 block text-[11px] text-[#777A72]">
            Split Method
          </label>
          <select
            value={splitMethod}
            onChange={(e) =>
              setSplitMethod(e.target.value as 'equal' | 'percentage' | 'fixed')
            }
            className="w-full rounded-xl border border-[#E8E6DF] bg-[#FAF9F6] px-3 py-2 text-xs text-[#20231F] focus:border-[#8B9B78] focus:outline-none"
          >
            <option value="equal">Equal Split</option>
            <option value="percentage">Custom Percentages (Name:Paid:Pct)</option>
            <option value="fixed">Custom Fixed Amounts (Name:Paid:Share)</option>
          </select>
        </div>

        <div className="sm:col-span-3">
          <label className="mb-1 block text-[11px] text-[#777A72]">
            Participants (comma-separated: Name:PaidAmount
            {splitMethod === 'percentage'
              ? ':Percentage'
              : splitMethod === 'fixed'
              ? ':FixedShare'
              : ''}
            )
          </label>
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              type="text"
              value={participantsText}
              onChange={(e) => setParticipantsText(e.target.value)}
              className="flex-1 rounded-xl border border-[#E8E6DF] bg-[#FAF9F6] px-3 py-2 text-xs text-[#20231F] focus:border-[#8B9B78] focus:outline-none"
            />
            <Button type="submit" variant="primary" size="sm" disabled={calculating}>
              {calculating ? 'Calculating...' : 'Calculate Split'}
            </Button>
          </div>
        </div>
      </form>

      {result && (
        <div className="grid grid-cols-1 gap-4 border-t border-[#E8E6DF] pt-4 md:grid-cols-2 text-xs">
          <div className="space-y-1.5">
            <p className="font-semibold text-[#20231F]">Participant Balances</p>
            {result.balances.map((b) => (
              <div
                key={b.name}
                className="flex justify-between rounded-lg bg-[#FAF9F6] px-3 py-2 border border-[#E8E6DF]"
              >
                <span>
                  {b.name} (paid {b.paidAmount}, share {b.shareAmount})
                </span>
                <strong
                  className={
                    Number(b.netBalance) >= 0 ? 'text-[#5C6B4B]' : 'text-amber-800'
                  }
                >
                  {Number(b.netBalance) >= 0 ? '+' : ''}
                  {b.netBalance} {result.currency}
                </strong>
              </div>
            ))}
          </div>

          <div className="space-y-1.5">
            <p className="font-semibold text-[#20231F]">Suggested Settlements</p>
            {result.settlements.length === 0 ? (
              <p className="text-[#777A72]">All balances are settled.</p>
            ) : (
              result.settlements.map((s, idx) => (
                <div
                  key={idx}
                  className="flex items-center gap-2 rounded-lg bg-[#EBF0E5]/55 px-3 py-2 border border-[#8B9B78]/40"
                >
                  <strong>{s.fromPerson}</strong>
                  <ArrowRight className="h-3.5 w-3.5 text-[#8B9B78]" />
                  <strong>{s.toPerson}</strong>
                  <span className="ml-auto font-semibold">
                    {s.amount} {s.currency}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};
