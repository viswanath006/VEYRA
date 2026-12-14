import React, { useState } from 'react';
import { ImageOff } from 'lucide-react';
import { photoService } from '../../services/photoService';
import type { PlacePhotoRef } from '../../types/discovery';

interface PlacePhotoProps {
  photo?: PlacePhotoRef | null;
  alt: string;
  className?: string;
  showAttribution?: boolean;
}

export const PlacePhoto: React.FC<PlacePhotoProps> = ({
  photo,
  alt,
  className = 'h-full w-full object-cover',
  showAttribution = false,
}) => {
  const [failed, setFailed] = useState(false);
  const src = photo ? photoService.resolvePhotoUrl(photo.proxyUrl) : null;

  if (!src || failed) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center bg-[#F0EEE8] text-[#777A72] p-4 text-center">
        <ImageOff className="h-6 w-6 text-[#8B9B78]" />
        <span className="mt-1.5 text-[11px]">Photo unavailable</span>
      </div>
    );
  }

  const firstAttr = photo?.authorAttributions?.[0];

  return (
    <div className="relative h-full w-full overflow-hidden">
      <img
        src={src}
        alt={alt}
        loading="lazy"
        onError={() => setFailed(true)}
        className={className}
      />
      {showAttribution && firstAttr?.displayName && (
        <div className="absolute bottom-2 right-2 rounded-md bg-[#20231F]/70 px-2 py-0.5 text-[10px] text-[#FAF9F6] backdrop-blur-xs">
          Photo:{' '}
          {firstAttr.uri ? (
            <a
              href={firstAttr.uri}
              target="_blank"
              rel="noopener noreferrer"
              className="underline hover:text-white"
            >
              {firstAttr.displayName}
            </a>
          ) : (
            firstAttr.displayName
          )}
        </div>
      )}
    </div>
  );
};
