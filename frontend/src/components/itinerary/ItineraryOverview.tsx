import React from 'react';
import {
  Calendar,
  CheckCircle2,
  Compass,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  Users,
  Wallet,
} from 'lucide-react';
import type { GeneratedItinerary } from '../../types/itinerary';
import { Button } from '../common/Button';

interface ItineraryOverviewProps {
  itinerary: GeneratedItinerary;
  revising: boolean;
  onRegenerateAll: () => void;
}

export const ItineraryOverview: React.FC<ItineraryOverviewProps> = ({
  itinerary,
  revising,
  onRegenerateAll,
}) => {
  return (
    <div className="rounded-3xl border border-[#E8E6DF] bg-white p-6 sm:p-8 shadow-xs">
      <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
        <div className="max-w-3xl">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EBF0E5] px-3 py-1 text-xs font-medium text-[#5C6B4B]">
              <Sparkles className="h-3.5 w-3.5" />
              AI-Curated Preview
            </span>
            <span
              className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-medium ${
                itinerary.validation.isFeasible
                  ? 'bg-[#EBF0E5] text-[#5C6B4B]'
                  : 'bg-amber-50 text-amber-800 border border-amber-200'
              }`}
            >
              {itinerary.validation.isFeasible ? (
                <CheckCircle2 className="h-3.5 w-3.5" />
              ) : (
                <ShieldAlert className="h-3.5 w-3.5" />
              )}
              Feasibility Score: {itinerary.validation.qualityScore}/100
            </span>
          </div>

          <h1 className="mt-3 font-serif text-3xl font-semibold text-[#20231F] sm:text-4xl">
            {itinerary.destinationName}
          </h1>
          <p className="mt-2.5 text-sm leading-relaxed text-[#777A72] sm:text-base">
            {itinerary.overviewSummary}
          </p>
        </div>

        <Button
          type="button"
          variant="outline"
          disabled={revising}
          onClick={onRegenerateAll}
          className="shrink-0"
        >
          <RefreshCw className={`h-4 w-4 ${revising ? 'animate-spin' : ''}`} />
          Regenerate Trip
        </Button>
      </div>

      <div className="mt-6 grid grid-cols-2 gap-3 border-t border-[#E8E6DF] pt-5 sm:grid-cols-4">
        <div className="rounded-xl bg-[#FAF9F6] p-3.5 border border-[#E8E6DF]">
          <p className="flex items-center gap-1.5 text-[11px] text-[#777A72]">
            <Calendar className="h-3.5 w-3.5 text-[#8B9B78]" />
            Dates
          </p>
          <p className="mt-1 text-xs font-semibold text-[#20231F]">
            {itinerary.departureDate} &rarr; {itinerary.returnDate}
          </p>
          <p className="text-[11px] text-[#777A72]">
            {itinerary.durationDays}{' '}
            {itinerary.durationDays === 1 ? 'Day' : 'Days'}
          </p>
        </div>

        <div className="rounded-xl bg-[#FAF9F6] p-3.5 border border-[#E8E6DF]">
          <p className="flex items-center gap-1.5 text-[11px] text-[#777A72]">
            <Users className="h-3.5 w-3.5 text-[#8B9B78]" />
            Travellers &amp; Pace
          </p>
          <p className="mt-1 text-xs font-semibold text-[#20231F] capitalize">
            {itinerary.travellers} · {itinerary.travelPace}
          </p>
        </div>

        <div className="rounded-xl bg-[#FAF9F6] p-3.5 border border-[#E8E6DF]">
          <p className="flex items-center gap-1.5 text-[11px] text-[#777A72]">
            <Compass className="h-3.5 w-3.5 text-[#8B9B78]" />
            Transport
          </p>
          <p className="mt-1 text-xs font-semibold text-[#20231F] capitalize">
            {itinerary.intercityTransport} ·{' '}
            {itinerary.localTransport.replace(/_/g, ' ')}
          </p>
        </div>

        <div className="rounded-xl bg-[#FAF9F6] p-3.5 border border-[#E8E6DF]">
          <p className="flex items-center gap-1.5 text-[11px] text-[#777A72]">
            <Wallet className="h-3.5 w-3.5 text-[#8B9B78]" />
            Budget Tier
          </p>
          <p className="mt-1 text-xs font-semibold text-[#20231F]">
            {itinerary.budgetPreference}
          </p>
          <p className="text-[11px] text-[#777A72]">Planning preference</p>
        </div>
      </div>
    </div>
  );
};
