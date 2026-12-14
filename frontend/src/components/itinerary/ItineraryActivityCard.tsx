import React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  HelpCircle,
  MapPin,
  Trash2,
} from 'lucide-react';
import type { ScheduledActivity } from '../../types/itinerary';
import { PlacePhoto } from '../discovery/PlacePhoto';
import { PlaceRating } from '../discovery/PlaceRating';

interface ItineraryActivityCardProps {
  activity: ScheduledActivity;
  index: number;
  isSelected: boolean;
  onSelect: () => void;
  onRemove: (placeId: string) => void;
}

export const ItineraryActivityCard: React.FC<ItineraryActivityCardProps> = ({
  activity,
  index,
  isSelected,
  onSelect,
  onRemove,
}) => {
  const { place } = activity;

  const hoursBadge =
    activity.openingHoursStatus === 'verified_open'
      ? {
          icon: CheckCircle2,
          label: 'Hours verified',
          cls: 'bg-[#EBF0E5] text-[#5C6B4B]',
        }
      : activity.openingHoursStatus === 'conflict_warning'
      ? {
          icon: AlertTriangle,
          label: 'Hours conflict',
          cls: 'bg-amber-50 text-amber-800 border border-amber-200',
        }
      : {
          icon: HelpCircle,
          label: 'Hours unverified',
          cls: 'bg-[#F0EEE8] text-[#777A72]',
        };

  const HoursIcon = hoursBadge.icon;

  return (
    <article
      onClick={onSelect}
      className={`group rounded-2xl border bg-white p-4 sm:p-5 transition-all cursor-pointer ${
        isSelected
          ? 'border-[#8B9B78] ring-1 ring-[#8B9B78]/50 shadow-sm'
          : 'border-[#E8E6DF] hover:border-[#8B9B78]/60'
      }`}
    >
      <div className="flex flex-col gap-4 sm:flex-row">
        <div className="relative h-32 w-full shrink-0 overflow-hidden rounded-xl bg-[#F0EEE8] sm:h-28 sm:w-36">
          <PlacePhoto photo={place.photos?.[0]} alt={place.name} />
          <span className="absolute left-2.5 top-2.5 flex h-6 w-6 items-center justify-center rounded-full bg-[#20231F] text-xs font-semibold text-[#FAF9F6]">
            {index + 1}
          </span>
        </div>

        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#20231F]">
              <Clock className="h-3.5 w-3.5 text-[#8B9B78]" />
              {activity.startTime} – {activity.endTime} (
              {activity.estimatedVisitDurationMinutes} min)
            </span>

            <div className="flex items-center gap-2">
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-medium ${hoursBadge.cls}`}
                title={activity.openingHoursNote || undefined}
              >
                <HoursIcon className="h-3 w-3" />
                {hoursBadge.label}
              </span>

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onRemove(activity.placeId);
                }}
                aria-label={`Remove ${place.name}`}
                title="Remove attraction from this day"
                className="rounded-full p-1.5 text-[#777A72] hover:bg-red-50 hover:text-red-600 transition-colors cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h4 className="font-serif text-lg font-semibold text-[#20231F]">
                {place.name}
              </h4>
              <PlaceRating
                rating={place.rating}
                userRatingCount={place.userRatingCount}
              />
            </div>

            {place.formattedAddress && (
              <p className="mt-1 flex items-start gap-1 text-xs text-[#777A72]">
                <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#8B9B78]" />
                <span>{place.formattedAddress}</span>
              </p>
            )}
          </div>

          <p className="text-xs leading-relaxed text-[#777A72]">
            {activity.reasonForSelection}
          </p>
        </div>
      </div>
    </article>
  );
};
