import { useEffect } from 'react';

interface MapMarkerProps {
  map: google.maps.Map | null;
  position: { lat: number; lng: number } | null;
  title: string;
  label?: string;
}

export const MapMarker: React.FC<MapMarkerProps> = ({
  map,
  position,
  title,
  label,
}) => {
  useEffect(() => {
    if (!map || !position || !window.google?.maps) return;

    const marker = new window.google.maps.Marker({
      map,
      position,
      title,
      label: label
        ? {
            text: label,
            color: '#FAF9F6',
            fontSize: '11px',
            fontWeight: '600',
          }
        : undefined,
    });

    return () => {
      marker.setMap(null);
    };
  }, [map, position?.lat, position?.lng, title, label]);

  return null;
};
