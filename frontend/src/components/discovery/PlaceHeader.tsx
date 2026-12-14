import React from 'react';
import { MapPin } from 'lucide-react';
import type { Place } from '../../types/discovery';
import { PlaceRating } from './PlaceRating';

interface PlaceHeaderProps {
  place: Place;
}

export const PlaceHeader: React.FC<PlaceHeaderProps> = ({ place }) => {
  return (
    <div>
      <div className="flex flex-wrap items-center gap-2">
        {(place.veyraCategory || place.primaryTypeDisplayName) && (
          <span className="rounded-full bg-[#EBF0E5] px-3 py-1 text-xs font-medium text-[#5C6B4B]">
            {place.primaryTypeDisplayName || place.veyraCategory}
          </span>
        )}
        <PlaceRating
          rating={place.rating}
          userRatingCount={place.userRatingCount}
        />
      </div>

      <h2
        id="place-detail-title"
        className="mt-3 font-serif text-2xl sm:text-3xl font-semibold text-[#20231F]"
      >
        {place.name}
      </h2>

      {place.formattedAddress && (
        <p className="mt-1.5 flex items-start gap-1.5 text-xs sm:text-sm text-[#777A72]">
          <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#8B9B78]" />
          <span>{place.formattedAddress}</span>
        </p>
      )}
    </div>
  );
};
