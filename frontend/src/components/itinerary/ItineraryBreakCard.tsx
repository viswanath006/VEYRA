import React from 'react';
import { Coffee, Utensils } from 'lucide-react';
import type { ScheduledBreak } from '../../types/itinerary';

interface ItineraryBreakCardProps {
  item: ScheduledBreak;
}

export const ItineraryBreakCard: React.FC<ItineraryBreakCardProps> = ({
  item,
}) => {
  const Icon = item.type === 'rest' ? Coffee : Utensils;

  return (
    <div className="flex items-center justify-between gap-3 rounded-xl border border-dashed border-[#E8E6DF] bg-[#FAF9F6] px-4 py-3 text-xs">
      <div className="flex items-center gap-2.5">
        <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#EBF0E5] text-[#5C6B4B]">
          <Icon className="h-3.5 w-3.5" />
        </span>
        <div>
          <p className="font-medium text-[#20231F]">{item.label}</p>
          <p className="text-[11px] text-[#777A72]">
            {item.durationMinutes} min break
          </p>
        </div>
      </div>
      <span className="font-medium text-[#20231F]">
        {item.startTime} – {item.endTime}
      </span>
    </div>
  );
};
