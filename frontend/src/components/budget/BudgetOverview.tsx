import React from 'react';
import { AlertTriangle, Wallet } from 'lucide-react';
import type { BudgetEstimateResponse } from '../../types/budget';
import { BudgetProgressBar } from './BudgetProgressBar';

interface BudgetOverviewProps {
  estimate: BudgetEstimateResponse;
  recordedSpent?: number;
}

export const BudgetOverview: React.FC<BudgetOverviewProps> = ({
  estimate,
  recordedSpent = 0,
}) => {
  const known = Number(estimate.totalKnownEstimate);
  const target =
    estimate.targetBudget !== null && estimate.targetBudget !== undefined
      ? Number(estimate.targetBudget)
      : null;

  return (
    <div className="rounded-2xl border border-[#E8E6DF] bg-white p-6 shadow-xs space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Wallet className="h-5 w-5 text-[#8B9B78]" />
          <h2 className="font-serif text-2xl font-semibold text-[#20231F]">
            Trip Budget Overview
          </h2>
        </div>

        <span
          className={`rounded-full px-3 py-1 text-xs font-medium ${
            estimate.isBudgetComplete
              ? 'bg-[#EBF0E5] text-[#5C6B4B]'
              : 'bg-amber-50 text-amber-800 border border-amber-200'
          }`}
        >
          {estimate.isBudgetComplete
            ? 'All categories provided'
            : `Incomplete (${estimate.unknownCategories.length} unknown)`}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <div className="rounded-xl border border-[#E8E6DF] bg-[#FAF9F6] p-4">
          <p className="text-[11px] text-[#777A72]">Known Estimate</p>
          <p className="mt-1 font-serif text-2xl font-semibold text-[#20231F]">
            {known.toLocaleString()} {estimate.currency}
          </p>
        </div>

        <div className="rounded-xl border border-[#E8E6DF] bg-[#FAF9F6] p-4">
          <p className="text-[11px] text-[#777A72]">Per Person</p>
          <p className="mt-1 font-serif text-2xl font-semibold text-[#20231F]">
            {Number(estimate.perPersonEstimate).toLocaleString()} {estimate.currency}
          </p>
        </div>

        <div className="rounded-xl border border-[#E8E6DF] bg-[#FAF9F6] p-4">
          <p className="text-[11px] text-[#777A72]">Daily Average</p>
          <p className="mt-1 font-serif text-2xl font-semibold text-[#20231F]">
            {Number(estimate.dailyAverageEstimate).toLocaleString()} {estimate.currency}
          </p>
        </div>

        <div className="rounded-xl border border-[#E8E6DF] bg-[#FAF9F6] p-4">
          <p className="text-[11px] text-[#777A72]">Recorded Actuals</p>
          <p className="mt-1 font-serif text-2xl font-semibold text-[#20231F]">
            {recordedSpent.toLocaleString()} {estimate.currency}
          </p>
        </div>
      </div>

      {target !== null && (
        <BudgetProgressBar
          spent={known}
          target={target}
          currency={estimate.currency}
        />
      )}

      {estimate.warnings.length > 0 && (
        <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3.5 text-xs text-amber-900 space-y-1">
          <div className="flex items-center gap-1.5 font-semibold">
            <AlertTriangle className="h-4 w-4 text-amber-700" />
            Budget Notices
          </div>
          {estimate.warnings.map((w, i) => (
            <p key={i}>• {w}</p>
          ))}
        </div>
      )}
    </div>
  );
};
