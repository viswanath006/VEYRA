import React, { useEffect, useState } from 'react';
import { ArrowLeft, Compass, Heart, Loader2 } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from '../components/common/Button';
import { DestinationCard } from '../components/discovery/DestinationCard';
import { PlaceDetailModal } from '../components/discovery/PlaceDetailModal';
import { useSavedPlaces } from '../hooks/useSavedPlaces';
import { discoveryService } from '../services/discoveryService';
import type { Place } from '../types/discovery';

export const SavedPlacesPage: React.FC = () => {
  const navigate = useNavigate();
  const { savedPlaceIds, loading: loadingIds, isSaved, toggleSavedPlace } =
    useSavedPlaces();

  const [places, setPlaces] = useState<Place[]>([]);
  const [loadingPlaces, setLoadingPlaces] = useState(false);
  const [selectedPlace, setSelectedPlace] = useState<Place | null>(null);

  useEffect(() => {
    let active = true;

    async function fetchSavedDetails() {
      if (savedPlaceIds.length === 0) {
        setPlaces([]);
        return;
      }

      setLoadingPlaces(true);
      const results = await Promise.allSettled(
        savedPlaceIds.map((id) => discoveryService.getPlaceDetails(id))
      );

      if (!active) return;

      const resolved: Place[] = [];
      results.forEach((res) => {
        if (res.status === 'fulfilled' && res.value) {
          resolved.push(res.value);
        }
      });

      setPlaces(resolved);
      setLoadingPlaces(false);
    }

    fetchSavedDetails();
    return () => {
      active = false;
    };
  }, [savedPlaceIds]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
      <div className="flex flex-col justify-between gap-4 border-b border-[#E8E6DF] pb-8 sm:flex-row sm:items-end">
        <div>
          <Link
            to="/dashboard"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#777A72] hover:text-[#20231F]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Dashboard
          </Link>
          <h1 className="mt-3 flex items-center gap-2.5 font-serif text-3xl font-semibold text-[#20231F] sm:text-4xl">
            <Heart className="h-6 w-6 text-[#8B9B78]" />
            Saved Places
          </h1>
          <p className="mt-2 text-sm text-[#777A72]">
            Freshly retrieved details for the places you&apos;ve saved across
            VEYRA.
          </p>
        </div>

        <Button variant="primary" onClick={() => navigate('/explore')}>
          <Compass className="h-4 w-4" />
          Explore More Places
        </Button>
      </div>

      {loadingIds || loadingPlaces ? (
        <div className="mt-10 flex items-center justify-center gap-2 py-16 text-sm text-[#777A72]">
          <Loader2 className="h-5 w-5 animate-spin text-[#8B9B78]" />
          Loading live place details...
        </div>
      ) : places.length === 0 ? (
        <div className="mt-10 flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#E8E6DF] bg-white px-6 py-16 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#EBF0E5] text-[#5C6B4B]">
            <Heart className="h-6 w-6" />
          </div>
          <h2 className="mt-4 font-serif text-2xl font-semibold text-[#20231F]">
            No saved places yet
          </h2>
          <p className="mt-2 max-w-md text-sm text-[#777A72]">
            {savedPlaceIds.length > 0
              ? 'We could not load live details for your saved place IDs right now. Please ensure the server-side Google Places service is configured.'
              : 'Explore destinations and tap the heart icon on any attraction, landmark, or restaurant to save it here.'}
          </p>
          <Button
            variant="outline"
            className="mt-6"
            onClick={() => navigate('/explore')}
          >
            <Compass className="h-4 w-4" />
            Discover Places
          </Button>
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {places.map((place) => (
            <DestinationCard
              key={place.placeId}
              place={place}
              isSaved={isSaved(place.placeId)}
              onToggleSave={toggleSavedPlace}
              onSelect={setSelectedPlace}
            />
          ))}
        </div>
      )}

      <PlaceDetailModal
        place={selectedPlace}
        isSaved={selectedPlace ? isSaved(selectedPlace.placeId) : false}
        onToggleSave={toggleSavedPlace}
        onClose={() => setSelectedPlace(null)}
      />
    </div>
  );
};
