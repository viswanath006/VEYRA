import React from 'react';
import { AlertCircle, ArrowRight, Clock, Footprints, Repeat } from 'lucide-react';
import type { NormalizedRoute } from '../../types/maps';
import { RouteLegCard } from './RouteLegCard';

interface TransitDetailsProps {
  route: NormalizedRoute;
}

export const TransitDetails: React.FC<TransitDetailsProps> = ({ route }) => {
  const details = route.transitDetails;
  if (!details) return null;

  const transitOrWalkSteps = route.steps.filter(
    (s) => s.transitDetails || s.travelMode === 'WALK'
  );

  return (
    <div className="mt-4 space-y-3 border-t border-[#E8E6DF] pt-4">
      <div className="flex flex-wrap items-center gap-2">
        {route.effectiveTransitType === 'mixed_public_transit' && (
          <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-medium text-amber-800 border border-amber-200">
            <AlertCircle className="h-3 w-3" />
            Mixed Public Transit ({details.vehicleTypes.join(', ').replace(/_/g, ' ')})
          </span>
        )}
        <span className="inline-flex items-center gap-1 rounded-full bg-[#F0EEE8] px-2.5 py-1 text-[11px] font-medium text-[#20231F]">
          <Repeat className="h-3 w-3 text-[#8B9B78]" />
          {details.transfers} {details.transfers === 1 ? 'transfer' : 'transfers'}
        </span>
        <span className="inline-flex items-center gap-1 rounded-full bg-[#F0EEE8] px-2.5 py-1 text-[11px] font-medium text-[#20231F]">
          <Footprints className="h-3 w-3 text-[#8B9B78]" />
          {details.walkingSegments} walking{' '}
          {details.walkingSegments === 1 ? 'segment' : 'segments'}
        </span>
      </div>

      {(details.boardingStop || details.arrivalStop) && (
        <div className="flex flex-wrap items-center gap-2 text-xs text-[#20231F]">
          <span className="font-medium">
            {details.boardingStop || 'Origin stop'}
          </span>
          <ArrowRight className="h-3.5 w-3.5 text-[#8B9B78]" />
          <span className="font-medium">
            {details.arrivalStop || 'Destination stop'}
          </span>
        </div>
      )}

      {(route.departureTime || route.arrivalTime) && (
        <div className="flex flex-wrap items-center gap-3 text-xs text-[#777A72]">
          <Clock className="h-3.5 w-3.5 text-[#8B9B78]" />
          {route.departureTime && (
            <span>
              Departs:{' '}
              <strong className="text-[#20231F]">
                {new Date(route.departureTime).toLocaleTimeString([], {
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </strong>
            </span>
          )}
          {route.arrivalTime && (
            <span>
              Arrives:{' '}
              <strong className="text-[#20231F]">
                {new Date(route.arrivalTime).toLocaleTimeString([], {
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </strong>
            </span>
          )}
        </div>
      )}

      {transitOrWalkSteps.length > 0 && (
        <div className="space-y-2">
          {transitOrWalkSteps.map((step) => (
            <RouteLegCard key={step.stepIndex} step={step} />
          ))}
        </div>
      )}
    </div>
  );
};
