import React from 'react';
import { ArrowDown, Navigation } from 'lucide-react';
import type { ScheduledTravelLeg } from '../../types/itinerary';

interface ItineraryTravelLegProps {
  leg: ScheduledTravelLeg;
}

export const ItineraryTravelLeg: React.FC<ItineraryTravelLegProps> = ({
  leg,
}) => {
  return (
    <div className="ml-4 flex items-center gap-2.5 border-l-2 border-[#E8E6DF] py-2 pl-4 text-xs text-[#777A72]">
      <ArrowDown className="h-3.5 w-3.5 shrink-0 text-[#8B9B78]" />
      <Navigation className="h-3 w-3 shrink-0 text-[#8B9B78]" />
      {leg.status === 'available' ? (
        <span>
          <strong className="text-[#20231F]">
            {leg.durationFormatted || 'Travel'}
          </strong>
          {leg.distanceKilometers !== null && leg.distanceKilometers !== undefined
            ? ` (${leg.distanceKilometers} km)`
            : ''}{' '}
          via {leg.travelMode.toLowerCase()}
        </span>
      ) : (
        <span className="text-amber-800">
          {leg.note || 'Travel duration unavailable; verify route manually.'}
        </span>
      )}
    </div>
  );
};
