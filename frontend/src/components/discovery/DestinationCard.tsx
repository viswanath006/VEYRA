import React from 'react';
import { ArrowUpRight, Heart, MapPin } from 'lucide-react';
import type { Place } from '../../types/discovery';
import { PlacePhoto } from './PlacePhoto';
import { PlaceRating } from './PlaceRating';

interface DiscoveryDestinationCardProps {
  place: Place;
  isSaved: boolean;
  isHighlighted?: boolean;
  onToggleSave: (placeId: string) => void;
  onSelect: (place: Place) => void;
  onHover?: (placeId: string | null) => void;
}

export const DestinationCard: React.FC<DiscoveryDestinationCardProps> = ({
  place,
  isSaved,
  isHighlighted = false,
  onToggleSave,
  onSelect,
  onHover,
}) => {
  return (
    <article
      onMouseEnter={() => onHover?.(place.placeId)}
      onMouseLeave={() => onHover?.(null)}
      className={`group flex flex-col overflow-hidden rounded-2xl border bg-white shadow-xs transition-all duration-300 hover:-translate-y-0.5 hover:shadow-md ${
        isHighlighted
          ? 'border-[#8B9B78] ring-1 ring-[#8B9B78]'
          : 'border-[#E8E6DF]'
      }`}
    >
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#F0EEE8]">
        <PlacePhoto
          photo={place.photos?.[0]}
          alt={place.name}
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
        />

        {(place.veyraCategory || place.primaryTypeDisplayName) && (
          <div className="absolute left-3.5 top-3.5">
            <span className="inline-flex items-center rounded-full bg-white/92 px-3 py-1 text-xs font-medium text-[#20231F] backdrop-blur-xs">
              {place.primaryTypeDisplayName || place.veyraCategory}
            </span>
          </div>
        )}

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleSave(place.placeId);
          }}
          aria-label={
            isSaved
              ? `Remove ${place.name} from saved places`
              : `Save ${place.name}`
          }
          className="absolute right-3.5 top-3.5 flex h-9 w-9 items-center justify-center rounded-full bg-white/92 text-[#20231F] shadow-xs transition-colors hover:bg-white cursor-pointer"
        >
          <Heart
            className={`h-4 w-4 ${
              isSaved ? 'fill-[#8B9B78] text-[#8B9B78]' : 'text-[#20231F]'
            }`}
          />
        </button>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-center justify-between gap-2">
          <PlaceRating
            rating={place.rating}
            userRatingCount={place.userRatingCount}
          />
        </div>

        <h3 className="mt-2 font-serif text-xl font-semibold text-[#20231F] line-clamp-1">
          {place.name}
        </h3>

        {place.formattedAddress && (
          <p className="mt-1.5 flex items-start gap-1.5 text-xs text-[#777A72] line-clamp-2 flex-1">
            <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#8B9B78]" />
            <span>{place.formattedAddress}</span>
          </p>
        )}

        <div className="mt-4 flex items-center justify-between border-t border-[#E8E6DF] pt-3.5">
          <span className="text-[11px] text-[#777A72]">
            {place.veyraCategory || 'Destination'}
          </span>
          <button
            type="button"
            onClick={() => onSelect(place)}
            className="inline-flex items-center gap-1 text-sm font-medium text-[#20231F] transition-colors hover:text-[#8B9B78] cursor-pointer"
          >
            View Details
            <ArrowUpRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </article>
  );
};
