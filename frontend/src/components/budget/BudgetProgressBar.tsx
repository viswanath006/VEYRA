import React from 'react';

interface BudgetProgressBarProps {
  spent: number;
  target: number;
  currency: string;
}

export const BudgetProgressBar: React.FC<BudgetProgressBarProps> = ({
  spent,
  target,
  currency,
}) => {
  const pct = target > 0 ? Math.min(100, Math.round((spent / target) * 100)) : 0;
  const isOver = spent > target;

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-xs">
        <span className="text-[#777A72]">
          Budget Utilization ({pct}%)
        </span>
        <span className="font-medium text-[#20231F]">
          {spent.toLocaleString()} / {target.toLocaleString()} {currency}
        </span>
      </div>
      <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#F0EEE8]">
        <div
          className={`h-full rounded-full transition-all ${
            isOver ? 'bg-red-500' : 'bg-[#8B9B78]'
          }`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
};
