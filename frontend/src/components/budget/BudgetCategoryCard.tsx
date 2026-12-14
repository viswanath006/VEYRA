import React from 'react';
import type { CostRecord } from '../../types/budget';
import { CostSourceIndicator } from './CostSourceIndicator';

interface BudgetCategoryCardProps {
  record: CostRecord;
}

export const BudgetCategoryCard: React.FC<BudgetCategoryCardProps> = ({
  record,
}) => {
  const hasAmount = record.amount !== null && record.amount !== undefined;

  return (
    <div className="rounded-2xl border border-[#E8E6DF] bg-white p-4 shadow-xs space-y-2">
      <div className="flex items-start justify-between gap-2">
        <p className="text-sm font-semibold text-[#20231F]">{record.label}</p>
        <CostSourceIndicator sourceType={record.source_type} />
      </div>

      <p className="font-serif text-2xl font-semibold text-[#20231F]">
        {hasAmount
          ? `${Number(record.amount).toLocaleString()} ${record.currency}`
          : 'Price unavailable'}
      </p>

      {record.estimate_method && (
        <p className="text-[11px] text-[#777A72]">{record.estimate_method}</p>
      )}

      {record.assumptions.length > 0 && (
        <ul className="space-y-0.5 text-[11px] text-[#777A72]">
          {record.assumptions.map((a, i) => (
            <li key={i}>• {a}</li>
          ))}
        </ul>
      )}
    </div>
  );
};
