import React from 'react';
import type { BudgetEstimateResponse } from '../../types/budget';
import { BudgetCategoryCard } from './BudgetCategoryCard';

interface BudgetBreakdownProps {
  estimate: BudgetEstimateResponse;
}

export const BudgetBreakdown: React.FC<BudgetBreakdownProps> = ({
  estimate,
}) => {
  const knownRecords = estimate.records.filter(
    (r) => r.amount !== null && r.amount !== undefined && Number(r.amount) > 0
  );
  const totalKnown = Number(estimate.totalKnownEstimate) || 1;

  return (
    <div className="space-y-6">
      {/* Distribution Bar (only plots known values, never unknown as zero) */}
      {knownRecords.length > 0 && (
        <div className="rounded-2xl border border-[#E8E6DF] bg-white p-5 shadow-xs space-y-3">
          <h3 className="font-serif text-lg font-semibold text-[#20231F]">
            Known Expense Distribution
          </h3>
          <div className="space-y-2.5">
            {knownRecords.map((r) => {
              const val = Number(r.amount);
              const pct = Math.round((val / totalKnown) * 100);
              return (
                <div key={r.category} className="space-y-1 text-xs">
                  <div className="flex justify-between">
                    <span className="font-medium text-[#20231F]">{r.label}</span>
                    <span className="text-[#777A72]">
                      {val.toLocaleString()} {r.currency} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-[#F0EEE8]">
                    <div
                      className="h-full rounded-full bg-[#8B9B78]"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Category Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {estimate.records.map((rec) => (
          <BudgetCategoryCard key={rec.category} record={rec} />
        ))}
      </div>
    </div>
  );
};
