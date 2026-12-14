import React from 'react';
import { ArrowUpRight, MapPin, X } from 'lucide-react';
import type { Place } from '../../types/discovery';
import { PlaceRating } from './PlaceRating';

interface DiscoveryMapInfoCardProps {
  place: Place;
  onOpenDetails: (place: Place) => void;
  onClose: () => void;
}

export const DiscoveryMapInfoCard: React.FC<DiscoveryMapInfoCardProps> = ({
  place,
  onOpenDetails,
  onClose,
}) => {
  return (
    <div className="absolute bottom-3 left-3 right-3 z-10 mx-auto max-w-md rounded-2xl border border-[#E8E6DF] bg-white p-4 shadow-xl">
      <button
        type="button"
        onClick={onClose}
        aria-label="Close selected place preview"
        className="absolute right-3 top-3 rounded-full p-1 text-[#777A72] hover:bg-[#F0EEE8] hover:text-[#20231F] cursor-pointer"
      >
        <X className="h-4 w-4" />
      </button>

      <div className="pr-6">
        <div className="flex items-center gap-2">
          {place.veyraCategory && (
            <span className="rounded-full bg-[#EBF0E5] px-2.5 py-0.5 text-[10px] font-medium text-[#5C6B4B]">
              {place.veyraCategory}
            </span>
          )}
          <PlaceRating
            rating={place.rating}
            userRatingCount={place.userRatingCount}
          />
        </div>

        <h4 className="mt-1.5 font-serif text-lg font-semibold text-[#20231F] truncate">
          {place.name}
        </h4>

        {place.formattedAddress && (
          <p className="mt-1 flex items-start gap-1 text-xs text-[#777A72] line-clamp-1">
            <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#8B9B78]" />
            <span>{place.formattedAddress}</span>
          </p>
        )}

        <button
          type="button"
          onClick={() => onOpenDetails(place)}
          className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[#20231F] hover:text-[#8B9B78] cursor-pointer"
        >
          View Full Details
          <ArrowUpRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
};
