import React from 'react';
import { Bus, Car, CheckCircle2, Clock, Route, Train } from 'lucide-react';
import type { NormalizedRoute } from '../../types/maps';
import { TransitDetails } from './TransitDetails';

interface RouteOptionCardProps {
  route: NormalizedRoute;
  index: number;
  isSelected: boolean;
  onSelect: (route: NormalizedRoute) => void;
}

export const RouteOptionCard: React.FC<RouteOptionCardProps> = ({
  route,
  index,
  isSelected,
  onSelect,
}) => {
  const Icon =
    route.requestedMode === 'car'
      ? Car
      : route.requestedMode === 'bus'
      ? Bus
      : Train;

  const modeLabel =
    route.effectiveTransitType === 'mixed_public_transit'
      ? 'Mixed Public Transit'
      : route.requestedMode.charAt(0).toUpperCase() + route.requestedMode.slice(1);

  return (
    <div
      onClick={() => onSelect(route)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect(route);
        }
      }}
      className={`rounded-2xl border p-5 transition-all cursor-pointer ${
        isSelected
          ? 'border-[#8B9B78] bg-white shadow-sm ring-1 ring-[#8B9B78]/40'
          : 'border-[#E8E6DF] bg-white/80 hover:border-[#8B9B78]/60 hover:bg-white'
      }`}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <span
            className={`flex h-10 w-10 items-center justify-center rounded-xl ${
              isSelected
                ? 'bg-[#20231F] text-[#FAF9F6]'
                : 'bg-[#F0EEE8] text-[#5C6B4B]'
            }`}
          >
            <Icon className="h-5 w-5" />
          </span>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h4 className="font-serif text-lg font-semibold text-[#20231F]">
                {modeLabel} · Option {index + 1}
              </h4>
              <span
                className={`rounded-full px-2.5 py-0.5 text-[10px] font-medium ${
                  route.isScheduleBased
                    ? 'bg-[#EBF0E5] text-[#5C6B4B]'
                    : 'bg-[#F0EEE8] text-[#777A72]'
                }`}
              >
                {route.isScheduleBased ? 'Live / Schedule Estimate' : 'General Route Estimate'}
              </span>
            </div>
            {route.summary && (
              <p className="mt-0.5 text-xs text-[#777A72]">Via {route.summary}</p>
            )}
          </div>
        </div>

        {isSelected && (
          <span className="inline-flex items-center gap-1 rounded-full bg-[#EBF0E5] px-3 py-1 text-xs font-medium text-[#5C6B4B]">
            <CheckCircle2 className="h-3.5 w-3.5" />
            Selected
          </span>
        )}
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
        <div className="rounded-xl bg-[#FAF9F6] px-3 py-2.5 border border-[#E8E6DF]">
          <p className="flex items-center gap-1 text-[11px] text-[#777A72]">
            <Clock className="h-3 w-3 text-[#8B9B78]" />
            Duration
          </p>
          <p className="mt-0.5 text-sm font-semibold text-[#20231F]">
            {route.durationFormatted || 'Unavailable'}
          </p>
        </div>

        <div className="rounded-xl bg-[#FAF9F6] px-3 py-2.5 border border-[#E8E6DF]">
          <p className="flex items-center gap-1 text-[11px] text-[#777A72]">
            <Route className="h-3 w-3 text-[#8B9B78]" />
            Distance
          </p>
          <p className="mt-0.5 text-sm font-semibold text-[#20231F]">
            {route.distanceKilometers !== null &&
            route.distanceKilometers !== undefined
              ? `${route.distanceKilometers} km`
              : 'Unavailable'}
          </p>
        </div>

        <div className="col-span-2 sm:col-span-1 rounded-xl bg-[#FAF9F6] px-3 py-2.5 border border-[#E8E6DF]">
          <p className="text-[11px] text-[#777A72]">Estimated Fare</p>
          <p className="mt-0.5 text-sm font-medium text-[#777A72]">
            Fare unavailable
          </p>
        </div>
      </div>

      {isSelected && route.transitDetails && <TransitDetails route={route} />}
    </div>
  );
};
