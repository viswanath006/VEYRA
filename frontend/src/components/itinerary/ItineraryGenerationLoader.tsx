import React from 'react';
import { Compass, Sparkles } from 'lucide-react';

export const ItineraryGenerationLoader: React.FC = () => {
  return (
    <div className="mx-auto max-w-2xl rounded-3xl border border-[#E8E6DF] bg-white p-8 sm:p-12 text-center shadow-xs">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#20231F] text-[#8B9B78] animate-pulse">
        <Compass className="h-7 w-7" />
      </div>
      <div className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-[#EBF0E5] px-3 py-1 text-xs font-medium text-[#5C6B4B]">
        <Sparkles className="h-3.5 w-3.5" />
        Crafting Your Schedule
      </div>
      <h2 className="mt-3 font-serif text-2xl font-semibold text-[#20231F]">
        Designing your personalized itinerary
      </h2>
      <p className="mt-2 text-sm text-[#777A72]">
        Selecting verified attractions, checking opening hours, calculating
        travel durations, and balancing meal &amp; rest breaks...
      </p>
      <div className="mt-7 space-y-3">
        <div className="h-3 w-full animate-pulse rounded-full bg-[#F0EEE8]" />
        <div className="h-3 w-5/6 mx-auto animate-pulse rounded-full bg-[#F0EEE8]" />
        <div className="h-3 w-4/6 mx-auto animate-pulse rounded-full bg-[#F0EEE8]" />
      </div>
    </div>
  );
};
