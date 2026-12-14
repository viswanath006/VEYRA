import React from 'react';
import { Sparkles } from 'lucide-react';
import type { BudgetOptimizeResponse } from '../../types/budget';

interface BudgetComparisonProps {
  optimization: BudgetOptimizeResponse | null;
}

export const BudgetComparison: React.FC<BudgetComparisonProps> = ({
  optimization,
}) => {
  if (!optimization || optimization.recommendations.length === 0) return null;

  return (
    <div className="rounded-2xl border border-[#E8E6DF] bg-white p-6 shadow-xs space-y-4">
      <div className="flex items-center gap-2">
        <Sparkles className="h-4.5 w-4.5 text-[#8B9B78]" />
        <h3 className="font-serif text-xl font-semibold text-[#20231F]">
          Budget Optimization Recommendations
        </h3>
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {optimization.recommendations.map((rec, idx) => (
          <div
            key={idx}
            className="rounded-xl border border-[#E8E6DF] bg-[#FAF9F6] p-4 text-xs space-y-1.5"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold text-[#20231F]">{rec.title}</span>
              <span className="rounded-full bg-[#EBF0E5] px-2 py-0.5 text-[10px] font-medium text-[#5C6B4B] capitalize">
                {rec.category.replace(/_/g, ' ')}
              </span>
            </div>
            <p className="leading-relaxed text-[#777A72]">{rec.explanation}</p>
          </div>
        ))}
      </div>
    </div>
  );
};
