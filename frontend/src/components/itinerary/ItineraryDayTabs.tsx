import React from 'react';
import type { ScheduledDay } from '../../types/itinerary';

interface ItineraryDayTabsProps {
  days: ScheduledDay[];
  activeDayNumber: number;
  onSelectDay: (dayNumber: number) => void;
}

export const ItineraryDayTabs: React.FC<ItineraryDayTabsProps> = ({
  days,
  activeDayNumber,
  onSelectDay,
}) => {
  return (
    <div
      className="flex gap-2 overflow-x-auto pb-1"
      role="tablist"
      aria-label="Itinerary days"
    >
      {days.map((day) => {
        const active = day.dayNumber === activeDayNumber;
        return (
          <button
            key={day.dayNumber}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onSelectDay(day.dayNumber)}
            className={`shrink-0 rounded-full px-4 py-2 text-xs font-medium transition-all cursor-pointer ${
              active
                ? 'bg-[#20231F] text-[#FAF9F6] shadow-xs'
                : 'border border-[#E8E6DF] bg-white text-[#777A72] hover:border-[#8B9B78] hover:text-[#20231F]'
            }`}
          >
            Day {day.dayNumber} · {day.weekday.slice(0, 3)}
          </button>
        );
      })}
    </div>
  );
};
