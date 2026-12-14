import { useEffect } from 'react';

interface RoutePolylineProps {
  map: google.maps.Map | null;
  encodedPolyline: string | null | undefined;
  isSelected?: boolean;
  fitBounds?: boolean;
}

export const RoutePolyline: React.FC<RoutePolylineProps> = ({
  map,
  encodedPolyline,
  isSelected = true,
  fitBounds = true,
}) => {
  useEffect(() => {
    if (
      !map ||
      !encodedPolyline ||
      !window.google?.maps?.geometry?.encoding
    ) {
      return;
    }

    const path = window.google.maps.geometry.encoding.decodePath(encodedPolyline);
    if (!path || path.length === 0) return;

    const polyline = new window.google.maps.Polyline({
      path,
      map,
      strokeColor: isSelected ? '#20231F' : '#9CA3AF',
      strokeOpacity: isSelected ? 0.92 : 0.45,
      strokeWeight: isSelected ? 5 : 3.5,
      zIndex: isSelected ? 10 : 1,
    });

    if (fitBounds && isSelected) {
      const bounds = new window.google.maps.LatLngBounds();
      path.forEach((pt) => bounds.extend(pt));
      map.fitBounds(bounds, { top: 48, right: 48, bottom: 48, left: 48 });
    }

    return () => {
      polyline.setMap(null);
    };
  }, [map, encodedPolyline, isSelected, fitBounds]);

  return null;
};
