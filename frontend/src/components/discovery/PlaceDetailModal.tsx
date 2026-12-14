import React, { useEffect, useState } from 'react';
import { Loader2, X } from 'lucide-react';
import { discoveryService } from '../../services/discoveryService';
import type { Place } from '../../types/discovery';
import { PlaceActionButtons } from './PlaceActionButtons';
import { PlaceHeader } from './PlaceHeader';
import { PlaceInformation } from './PlaceInformation';
import { PlaceOpeningHours } from './PlaceOpeningHours';
import { PlacePhotoGallery } from './PlacePhotoGallery';

interface PlaceDetailModalProps {
  place: Place | null;
  isSaved: boolean;
  onToggleSave: (placeId: string) => void;
  onClose: () => void;
}

export const PlaceDetailModal: React.FC<PlaceDetailModalProps> = ({
  place,
  isSaved,
  onToggleSave,
  onClose,
}) => {
  const [detailedPlace, setDetailedPlace] = useState<Place | null>(place);
  const [loadingDetails, setLoadingDetails] = useState(false);

  useEffect(() => {
    if (!place) {
      setDetailedPlace(null);
      return;
    }

    setDetailedPlace(place);
    const controller = new AbortController();
    setLoadingDetails(true);

    discoveryService
      .getPlaceDetails(place.placeId, controller.signal)
      .then((fresh) => {
        setDetailedPlace(fresh);
      })
      .catch(() => {
        // Keep summary place data if details request fails or is cancelled
      })
      .finally(() => {
        setLoadingDetails(false);
      });

    return () => controller.abort();
  }, [place?.placeId]);

  if (!place || !detailedPlace) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#20231F]/45 backdrop-blur-[2px] p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="place-detail-title"
    >
      <div className="relative max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[#E8E6DF] bg-white p-6 sm:p-8 shadow-2xl space-y-5">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close place details"
          className="absolute right-4 top-4 z-10 rounded-full bg-[#FAF9F6] p-2 text-[#20231F] border border-[#E8E6DF] hover:bg-[#F0EEE8] transition-colors cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>

        <PlacePhotoGallery
          photos={detailedPlace.photos}
          placeName={detailedPlace.name}
        />

        <PlaceHeader place={detailedPlace} />

        {loadingDetails && (
          <div className="flex items-center gap-2 text-xs text-[#777A72]">
            <Loader2 className="h-3.5 w-3.5 animate-spin text-[#8B9B78]" />
            Loading live hours &amp; details...
          </div>
        )}

        <PlaceInformation place={detailedPlace} />

        <PlaceOpeningHours
          currentOpeningHours={detailedPlace.currentOpeningHours}
          regularOpeningHours={detailedPlace.regularOpeningHours}
        />

        <p className="text-[10px] text-[#777A72]">
          Place data powered by Google Places · Retrieved{' '}
          {new Date(detailedPlace.dataRetrievedAt).toLocaleDateString()}
        </p>

        <PlaceActionButtons
          place={detailedPlace}
          isSaved={isSaved}
          onToggleSave={onToggleSave}
          onClose={onClose}
        />
      </div>
    </div>
  );
};
