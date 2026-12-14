import React, { useState } from 'react';
import type { PlacePhotoRef } from '../../types/discovery';
import { PlacePhoto } from './PlacePhoto';

interface PlacePhotoGalleryProps {
  photos: PlacePhotoRef[];
  placeName: string;
}

export const PlacePhotoGallery: React.FC<PlacePhotoGalleryProps> = ({
  photos,
  placeName,
}) => {
  const [activeIndex, setActiveIndex] = useState(0);
  const activePhoto = photos[activeIndex] || null;

  return (
    <div className="space-y-2.5">
      <div className="h-60 sm:h-72 w-full overflow-hidden rounded-2xl border border-[#E8E6DF] bg-[#F0EEE8]">
        <PlacePhoto
          photo={activePhoto}
          alt={placeName}
          showAttribution
        />
      </div>

      {photos.length > 1 && (
        <div className="flex gap-2 overflow-x-auto pb-1">
          {photos.map((photo, idx) => (
            <button
              key={photo.name}
              type="button"
              onClick={() => setActiveIndex(idx)}
              aria-label={`View photo ${idx + 1} of ${placeName}`}
              className={`h-14 w-20 shrink-0 overflow-hidden rounded-lg border transition-all cursor-pointer ${
                idx === activeIndex
                  ? 'border-[#20231F] ring-1 ring-[#20231F]'
                  : 'border-[#E8E6DF] opacity-75 hover:opacity-100'
              }`}
            >
              <PlacePhoto photo={photo} alt={`${placeName} thumbnail ${idx + 1}`} />
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
