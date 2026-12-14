import React from 'react';
import { Compass, RotateCcw } from 'lucide-react';
import type { Place } from '../../types/discovery';
import { Button } from '../common/Button';
import { DestinationCard } from './DestinationCard';

interface DestinationGridProps {
  places: Place[];
  loading: boolean;
  hasSearched: boolean;
  highlightedPlaceId: string | null;
  isSaved: (placeId: string) => boolean;
  onToggleSave: (placeId: string) => void;
  onSelectPlace: (place: Place) => void;
  onHoverPlace: (placeId: string | null) => void;
  onReset: () => void;
}

export const DestinationGrid: React.FC<DestinationGridProps> = ({
  places,
  loading,
  hasSearched,
  highlightedPlaceId,
  isSaved,
  onToggleSave,
  onSelectPlace,
  onHoverPlace,
  onReset,
}) => {
  if (loading) {
    return (
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
        {[1, 2, 3, 4, 5, 6].map((n) => (
          <div
            key={n}
            className="h-80 animate-pulse rounded-2xl border border-[#E8E6DF] bg-[#F0EEE8]"
          />
        ))}
      </div>
    );
  }

  if (places.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#E8E6DF] bg-white px-6 py-16 text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#F0EEE8] text-[#8B9B78]">
          <Compass className="h-6 w-6" />
        </div>
        <h2 className="mt-4 font-serif text-2xl font-semibold text-[#20231F]">
          {hasSearched
            ? 'No places match your filters'
            : 'Select a destination to begin'}
        </h2>
        <p className="mt-2 max-w-md text-sm text-[#777A72]">
          {hasSearched
            ? 'Try adjusting your minimum rating, distance, or category filter.'
            : 'Search for any city, town, or tourist region—like Hyderabad, Goa, Munnar, or Kyoto—to discover real-world attractions.'}
        </p>
        {hasSearched && (
          <Button variant="outline" className="mt-6" onClick={onReset}>
            <RotateCcw className="h-4 w-4" />
            Reset Filters
          </Button>
        )}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
      {places.map((place) => (
        <DestinationCard
          key={place.placeId}
          place={place}
          isSaved={isSaved(place.placeId)}
          isHighlighted={highlightedPlaceId === place.placeId}
          onToggleSave={onToggleSave}
          onSelect={onSelectPlace}
          onHover={onHoverPlace}
        />
      ))}
    </div>
  );
};
