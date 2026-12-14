import { useEffect } from 'react';
import type { Place } from '../../types/discovery';

interface DiscoveryMarkerProps {
  map: google.maps.Map | null;
  place: Place;
  index: number;
  isHighlighted: boolean;
  onClick: (place: Place) => void;
}

export const DiscoveryMarker: React.FC<DiscoveryMarkerProps> = ({
  map,
  place,
  index,
  isHighlighted,
  onClick,
}) => {
  useEffect(() => {
    if (
      !map ||
      !window.google?.maps ||
      place.latitude === null ||
      place.latitude === undefined ||
      place.longitude === null ||
      place.longitude === undefined
    ) {
      return;
    }

    const marker = new window.google.maps.Marker({
      map,
      position: { lat: place.latitude, lng: place.longitude },
      title: place.name,
      label: {
        text: String(index + 1),
        color: '#FAF9F6',
        fontSize: '11px',
        fontWeight: '600',
      },
      zIndex: isHighlighted ? 20 : 5,
    });

    const listener = marker.addListener('click', () => onClick(place));

    return () => {
      window.google.maps.event.removeListener(listener);
      marker.setMap(null);
    };
  }, [
    map,
    place.placeId,
    place.latitude,
    place.longitude,
    place.name,
    index,
    isHighlighted,
  ]);

  return null;
};
