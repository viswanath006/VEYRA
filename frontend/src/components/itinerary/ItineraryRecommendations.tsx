import React from 'react';
import { Sparkles } from 'lucide-react';

interface ItineraryRecommendationsProps {
  recommendations: string[];
}

export const ItineraryRecommendations: React.FC<
  ItineraryRecommendationsProps
> = ({ recommendations }) => {
  if (recommendations.length === 0) return null;

  return (
    <div className="rounded-2xl border border-[#E8E6DF] bg-white p-6 shadow-xs">
      <div className="flex items-center gap-2">
        <Sparkles className="h-4.5 w-4.5 text-[#8B9B78]" />
        <h3 className="font-serif text-xl font-semibold text-[#20231F]">
          AI Planning Recommendations
        </h3>
      </div>
      <ul className="mt-3.5 space-y-2 text-xs leading-relaxed text-[#777A72]">
        {recommendations.map((rec, idx) => (
          <li key={idx} className="flex items-start gap-2">
            <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-[#8B9B78]" />
            <span>{rec}</span>
          </li>
        ))}
      </ul>
    </div>
  );
};
