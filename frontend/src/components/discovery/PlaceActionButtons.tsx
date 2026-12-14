import React from 'react';
import { ExternalLink, Heart, Navigation } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import type { Place } from '../../types/discovery';
import { Button } from '../common/Button';

interface PlaceActionButtonsProps {
  place: Place;
  isSaved: boolean;
  onToggleSave: (placeId: string) => void;
  onClose?: () => void;
}

export const PlaceActionButtons: React.FC<PlaceActionButtonsProps> = ({
  place,
  isSaved,
  onToggleSave,
  onClose,
}) => {
  const navigate = useNavigate();

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E8E6DF] pt-5">
      <Button
        type="button"
        variant="outline"
        onClick={() => onToggleSave(place.placeId)}
      >
        <Heart
          className={`h-4 w-4 ${
            isSaved ? 'fill-[#8B9B78] text-[#8B9B78]' : 'text-[#20231F]'
          }`}
        />
        {isSaved ? 'Saved' : 'Save Place'}
      </Button>

      <div className="flex flex-wrap gap-2.5">
        {place.googleMapsUri && (
          <a
            href={place.googleMapsUri}
            target="_blank"
            rel="noopener noreferrer"
          >
            <Button type="button" variant="outline">
              <ExternalLink className="h-4 w-4" />
              Google Maps
            </Button>
          </a>
        )}

        <Button
          type="button"
          variant="primary"
          onClick={() => {
            onClose?.();
            navigate(
              `/plan?destination=${encodeURIComponent(
                place.formattedAddress || place.name
              )}`
            );
          }}
        >
          <Navigation className="h-4 w-4" />
          Plan Route Here
        </Button>
      </div>
    </div>
  );
};
