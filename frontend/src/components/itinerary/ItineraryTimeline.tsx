import React from 'react';
import { RefreshCw } from 'lucide-react';
import type { ScheduledDay } from '../../types/itinerary';
import { Button } from '../common/Button';
import { ItineraryActivityCard } from './ItineraryActivityCard';
import { ItineraryBreakCard } from './ItineraryBreakCard';
import { ItineraryTravelLeg } from './ItineraryTravelLeg';

interface ItineraryTimelineProps {
  day: ScheduledDay;
  selectedActivityId: string | null;
  revising: boolean;
  onSelectActivity: (activityId: string) => void;
  onRemoveActivity: (placeId: string) => void;
  onRegenerateDay: (dayNumber: number) => void;
}

export const ItineraryTimeline: React.FC<ItineraryTimelineProps> = ({
  day,
  selectedActivityId,
  revising,
  onSelectActivity,
  onRemoveActivity,
  onRegenerateDay,
}) => {
  return (
    <div className="space-y-4">
      {/* Day Header */}
      <div className="rounded-2xl border border-[#E8E6DF] bg-white p-5 shadow-xs">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#8B9B78] font-semibold uppercase tracking-wider">
              <span>
                Day {day.dayNumber} · {day.weekday} ({day.date})
              </span>
              {day.isArrivalDay && (
                <span className="rounded-full bg-[#EBF0E5] px-2 py-0.5 text-[10px] text-[#5C6B4B]">
                  Arrival Day
                </span>
              )}
              {day.isDepartureDay && (
                <span className="rounded-full bg-[#F0EEE8] px-2 py-0.5 text-[10px] text-[#20231F]">
                  Departure Day
                </span>
              )}
            </div>
            <h2 className="mt-1 font-serif text-2xl font-semibold text-[#20231F]">
              {day.theme}
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-[#777A72]">
              {day.summary}
            </p>
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={revising}
            onClick={() => onRegenerateDay(day.dayNumber)}
            className="shrink-0 self-start"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${revising ? 'animate-spin' : ''}`} />
            Regenerate Day
          </Button>
        </div>
      </div>

      {/* Activities & Travel Legs */}
      {day.activities.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#E8E6DF] bg-white p-8 text-center text-sm text-[#777A72]">
          No activities scheduled for this day within the available time window.
        </div>
      ) : (
        <div className="space-y-1">
          {day.activities.map((act, idx) => (
            <React.Fragment key={act.activityId}>
              {act.travelFromPrevious && (
                <ItineraryTravelLeg leg={act.travelFromPrevious} />
              )}
              <ItineraryActivityCard
                activity={act}
                index={idx}
                isSelected={selectedActivityId === act.activityId}
                onSelect={() => onSelectActivity(act.activityId)}
                onRemove={onRemoveActivity}
              />
            </React.Fragment>
          ))}
        </div>
      )}

      {/* Meal & Rest Breaks */}
      {day.breaks.length > 0 && (
        <div className="space-y-2 pt-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#777A72]">
            Meal &amp; Rest Breaks
          </p>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {day.breaks.map((b, i) => (
              <ItineraryBreakCard key={`${b.type}-${i}`} item={b} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
