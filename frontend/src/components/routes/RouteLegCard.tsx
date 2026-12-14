import React from 'react';
import { Footprints, Navigation, Train } from 'lucide-react';
import type { RouteStep } from '../../types/maps';

interface RouteLegCardProps {
  step: RouteStep;
}

export const RouteLegCard: React.FC<RouteLegCardProps> = ({ step }) => {
  const isWalk = step.travelMode === 'WALK';
  const isTransit = Boolean(step.transitDetails);

  return (
    <div className="flex items-start gap-3 rounded-xl border border-[#E8E6DF] bg-[#FAF9F6] p-3 text-xs">
      <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white text-[#5C6B4B] border border-[#E8E6DF]">
        {isWalk ? (
          <Footprints className="h-3.5 w-3.5" />
        ) : isTransit ? (
          <Train className="h-3.5 w-3.5" />
        ) : (
          <Navigation className="h-3.5 w-3.5" />
        )}
      </span>

      <div className="min-w-0 flex-1">
        {isTransit && step.transitDetails ? (
          <>
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-semibold text-[#20231F]">
                {step.transitDetails.line?.shortName ||
                  step.transitDetails.line?.name ||
                  step.transitDetails.line?.vehicleName ||
                  'Transit'}
              </span>
              {step.transitDetails.line?.vehicleType && (
                <span className="rounded-full bg-[#EBF0E5] px-2 py-0.5 text-[10px] font-medium text-[#5C6B4B]">
                  {step.transitDetails.line.vehicleType.replace(/_/g, ' ')}
                </span>
              )}
              {step.durationFormatted && (
                <span className="ml-auto text-[#777A72]">
                  {step.durationFormatted}
                </span>
              )}
            </div>
            <p className="mt-1 text-[#777A72]">
              {step.transitDetails.departureStop || 'Boarding stop'} &rarr;{' '}
              {step.transitDetails.arrivalStop || 'Arrival stop'}
              {step.transitDetails.stopCount
                ? ` (${step.transitDetails.stopCount} stops)`
                : ''}
            </p>
          </>
        ) : (
          <div className="flex items-start justify-between gap-2">
            <p className="text-[#20231F]">
              {step.instruction ||
                (isWalk ? 'Walk to next connection' : 'Continue on route')}
            </p>
            <span className="shrink-0 text-[#777A72]">
              {step.durationFormatted ||
                (step.distanceMeters ? `${step.distanceMeters} m` : '')}
            </span>
          </div>
        )}
      </div>
    </div>
  );
};
