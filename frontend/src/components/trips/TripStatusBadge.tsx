import React from 'react';
import type { TripStatus } from '../../types/trips';

const STATUS_STYLE: Record<TripStatus, string> = {
  draft: 'bg-[#F0EEE8] text-[#777A72]',
  planned: 'bg-[#EBF0E5] text-[#5C6B4B]',
  ongoing: 'bg-emerald-50 text-emerald-800 border border-emerald-200',
  completed: 'bg-stone-100 text-stone-700',
  archived: 'bg-amber-50 text-amber-800 border border-amber-200',
};

export const TripStatusBadge: React.FC<{ status: TripStatus }> = ({
  status,
}) => {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-medium capitalize ${
        STATUS_STYLE[status] || STATUS_STYLE.planned
      }`}
    >
      {status}
    </span>
  );
};
