import React from 'react';
import { Star } from 'lucide-react';

interface PlaceRatingProps {
  rating?: number | null;
  userRatingCount?: number | null;
}

export const PlaceRating: React.FC<PlaceRatingProps> = ({
  rating,
  userRatingCount,
}) => {
  if (rating === null || rating === undefined) {
    return (
      <span className="inline-flex items-center gap-1 text-xs text-[#777A72]">
        Rating unavailable
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#20231F]">
      <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-500" />
      <span>{rating.toFixed(1)}</span>
      {userRatingCount !== null && userRatingCount !== undefined && (
        <span className="text-[#777A72]">
          ({userRatingCount.toLocaleString()})
        </span>
      )}
    </span>
  );
};
