import React from 'react';
import { ArrowRight, Clock, Compass, Route } from 'lucide-react';
import type { NormalizedRoute, SelectedLocation } from '../../types/maps';

interface JourneySummaryCardProps {
  origin: SelectedLocation;
  destination: SelectedLocation;
  route: NormalizedRoute;
}

export const JourneySummaryCard: React.FC<JourneySummaryCardProps> = ({
  origin,
  destination,
  route,
}) => {
  return (
    <div className="rounded-2xl border border-[#8B9B78]/50 bg-[#EBF0E5]/45 p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#5C6B4B]">
          <Compass className="h-3.5 w-3.5" />
          Selected Journey Summary
        </span>
        <span className="text-[11px] text-[#777A72]">
          {route.isScheduleBased ? 'Schedule / Traffic-Aware' : 'Indicative Estimate'}
        </span>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2 text-base font-serif font-semibold text-[#20231F]">
        <span>{origin.name}</span>
        <ArrowRight className="h-4 w-4 text-[#8B9B78]" />
        <span>{destination.name}</span>
      </div>

      <div className="mt-4 flex flex-wrap gap-6 text-xs text-[#777A72]">
        <span className="inline-flex items-center gap-1.5">
          <Clock className="h-3.5 w-3.5 text-[#8B9B78]" />
          Estimated Duration:{' '}
          <strong className="text-[#20231F]">
            {route.durationFormatted || 'N/A'}
          </strong>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <Route className="h-3.5 w-3.5 text-[#8B9B78]" />
          Distance:{' '}
          <strong className="text-[#20231F]">
            {route.distanceKilometers !== null &&
            route.distanceKilometers !== undefined
              ? `${route.distanceKilometers} km`
              : 'N/A'}
          </strong>
        </span>
      </div>
    </div>
  );
};
