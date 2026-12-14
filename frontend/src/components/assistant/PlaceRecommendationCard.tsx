import React from 'react';
import { MapPin, Star } from 'lucide-react';
import type { AssistantPlaceRecommendation } from '../../types/assistant';

interface PlaceRecommendationCardProps {
  recommendations: AssistantPlaceRecommendation[];
}

export const PlaceRecommendationCard: React.FC<
  PlaceRecommendationCardProps
> = ({ recommendations }) => {
  if (!recommendations || recommendations.length === 0) return null;

  return (
    <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
      {recommendations.map((rec) => (
        <div
          key={rec.placeId}
          className="rounded-xl border border-[#E8E6DF] bg-[#FAF9F6] p-3 text-xs"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="font-semibold text-[#20231F] truncate">
              {rec.name}
            </span>
            {rec.rating !== null && rec.rating !== undefined && (
              <span className="inline-flex items-center gap-1 shrink-0 text-[11px] font-medium text-[#20231F]">
                <Star className="h-3 w-3 fill-amber-400 text-amber-500" />
                {rec.rating.toFixed(1)}
              </span>
            )}
          </div>
          {rec.category && (
            <p className="mt-0.5 text-[10px] font-medium text-[#5C6B4B]">
              {rec.category}
            </p>
          )}
          {rec.formattedAddress && (
            <p className="mt-1 flex items-start gap-1 text-[11px] text-[#777A72] line-clamp-1">
              <MapPin className="mt-0.5 h-3 w-3 shrink-0 text-[#8B9B78]" />
              <span>{rec.formattedAddress}</span>
            </p>
          )}
        </div>
      ))}
    </div>
  );
};
