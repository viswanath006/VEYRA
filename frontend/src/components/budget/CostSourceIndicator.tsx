import React from 'react';
import { Calculator, CheckCircle2, HelpCircle, User } from 'lucide-react';
import type { CostSourceType } from '../../types/budget';

interface CostSourceIndicatorProps {
  sourceType: CostSourceType;
}

const SOURCE_META: Record<
  CostSourceType,
  { label: string; tooltip: string; icon: React.ElementType; cls: string }
> = {
  verified_provider_quote: {
    label: 'Verified Quote',
    tooltip: 'Fare returned by connected provider.',
    icon: CheckCircle2,
    cls: 'bg-[#EBF0E5] text-[#5C6B4B]',
  },
  user_entered: {
    label: 'User Estimate',
    tooltip: 'Amount entered manually.',
    icon: User,
    cls: 'bg-[#F0EEE8] text-[#20231F]',
  },
  calculated_estimate: {
    label: 'Calculated',
    tooltip: 'Calculated from your supplied inputs.',
    icon: Calculator,
    cls: 'bg-[#EBF0E5]/70 text-[#5C6B4B]',
  },
  unknown: {
    label: 'Unknown',
    tooltip: 'Price information unavailable.',
    icon: HelpCircle,
    cls: 'bg-amber-50 text-amber-800 border border-amber-200',
  },
};

export const CostSourceIndicator: React.FC<CostSourceIndicatorProps> = ({
  sourceType,
}) => {
  const meta = SOURCE_META[sourceType];
  const Icon = meta.icon;

  return (
    <span
      title={meta.tooltip}
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-medium ${meta.cls}`}
    >
      <Icon className="h-3 w-3" />
      {meta.label}
    </span>
  );
};
