import React from 'react';
import { Clock, Info } from 'lucide-react';
import type { OpeningHoursInfo } from '../../types/discovery';

interface PlaceOpeningHoursProps {
  currentOpeningHours?: OpeningHoursInfo | null;
  regularOpeningHours?: OpeningHoursInfo | null;
}

export const PlaceOpeningHours: React.FC<PlaceOpeningHoursProps> = ({
  currentOpeningHours,
  regularOpeningHours,
}) => {
  const activeHours = currentOpeningHours || regularOpeningHours;
  const openNow = currentOpeningHours?.openNow;

  if (!activeHours || (!activeHours.weekdayDescriptions?.length && openNow === undefined)) {
    return (
      <div className="rounded-xl border border-[#E8E6DF] bg-[#FAF9F6] p-4">
        <div className="flex items-center gap-2 text-xs font-medium text-[#20231F]">
          <Clock className="h-4 w-4 text-[#8B9B78]" />
          Opening Hours
        </div>
        <p className="mt-1.5 text-xs text-[#777A72]">Hours unavailable</p>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-[#E8E6DF] bg-[#FAF9F6] p-4 space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="flex items-center gap-2 text-xs font-semibold text-[#20231F]">
          <Clock className="h-4 w-4 text-[#8B9B78]" />
          {currentOpeningHours ? 'Current Opening Hours' : 'Regular Opening Hours'}
        </span>

        {openNow !== null && openNow !== undefined && (
          <span
            className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
              openNow
                ? 'bg-[#EBF0E5] text-[#5C6B4B]'
                : 'bg-amber-50 text-amber-800 border border-amber-200'
            }`}
          >
            {openNow ? 'Open now' : 'Currently closed'}
          </span>
        )}
      </div>

      {activeHours.weekdayDescriptions?.length > 0 && (
        <ul className="space-y-1 text-xs text-[#777A72]">
          {activeHours.weekdayDescriptions.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      )}

      <p className="flex items-start gap-1.5 pt-1 text-[11px] text-[#777A72]">
        <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#8B9B78]" />
        <span>
          Live open/closed status reflects current local time and does not
          guarantee hours on a future travel date.
        </span>
      </p>
    </div>
  );
};
