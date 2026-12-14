import React from 'react';
import { ArrowRight } from 'lucide-react';
import type { ProposalChangeItem } from '../../types/proposals';

interface ChangeComparisonProps {
  changes: ProposalChangeItem[];
}

export const ChangeComparison: React.FC<ChangeComparisonProps> = ({
  changes,
}) => {
  if (!changes || changes.length === 0) return null;

  return (
    <div className="space-y-2.5">
      {changes.map((c, idx) => (
        <div
          key={idx}
          className="rounded-xl border border-[#E8E6DF] bg-[#FAF9F6] p-3.5 text-xs space-y-2"
        >
          <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-[#5C6B4B]">
            <span>
              Day {c.dayNumber}
              {c.timeSlot ? ` · ${c.timeSlot}` : ''}
            </span>
          </div>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-11 sm:items-center">
            <div className="sm:col-span-5 rounded-lg bg-white p-2.5 border border-[#E8E6DF]">
              <p className="text-[10px] text-[#777A72]">Current</p>
              <p className="mt-0.5 font-medium text-[#20231F]">
                {c.currentLabel || 'Existing schedule'}
              </p>
            </div>

            <div className="hidden sm:flex sm:col-span-1 justify-center">
              <ArrowRight className="h-4 w-4 text-[#8B9B78]" />
            </div>

            <div className="sm:col-span-5 rounded-lg bg-[#EBF0E5]/70 p-2.5 border border-[#8B9B78]/40">
              <p className="text-[10px] text-[#5C6B4B]">Suggested</p>
              <p className="mt-0.5 font-semibold text-[#20231F]">
                {c.suggestedLabel}
              </p>
            </div>
          </div>

          <p className="text-[11px] text-[#777A72]">{c.reason}</p>
        </div>
      ))}
    </div>
  );
};
