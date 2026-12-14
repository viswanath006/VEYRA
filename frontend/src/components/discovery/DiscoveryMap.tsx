import React, { useCallback, useEffect, useRef, useState } from 'react';
import { importLibrary, setOptions } from '@googlemaps/js-api-loader';
import { AlertCircle } from 'lucide-react';
import type { Place } from '../../types/discovery';
import type { SelectedLocation } from '../../types/maps';
import { LeafletFallbackMap } from '../maps/LeafletFallbackMap';
import { DiscoveryMapControls } from './DiscoveryMapControls';
import { DiscoveryMapInfoCard } from './DiscoveryMapInfoCard';
import { DiscoveryMarker } from './DiscoveryMarker';

interface DiscoveryMapProps {
  destination: SelectedLocation | null;
  places: Place[];
  highlightedPlaceId: string | null;
  onSelectPlaceDetails: (place: Place) => void;
  onHighlightPlace: (placeId: string | null) => void;
}

const browserKey = import.meta.env.VITE_GOOGLE_MAPS_BROWSER_KEY || '';
const isBrowserKeyConfigured = Boolean(
  browserKey && !browserKey.includes('your-google-maps')
);

let optionsInitialized = false;

export const DiscoveryMap: React.FC<DiscoveryMapProps> = ({
  destination,
  places,
  highlightedPlaceId,
  onSelectPlaceDetails,
  onHighlightPlace,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [mapInstance, setMapInstance] = useState<google.maps.Map | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [activeMarkerPlace, setActiveMarkerPlace] = useState<Place | null>(null);

  useEffect(() => {
    if (!isBrowserKeyConfigured || !containerRef.current) return;

    let cancelled = false;

    async function initMap() {
      try {
        if (!optionsInitialized) {
          setOptions({ key: browserKey, v: 'weekly' });
          optionsInitialized = true;
        }
        const { Map } = (await importLibrary('maps')) as google.maps.MapsLibrary;
        if (cancelled || !containerRef.current) return;

        const center = destination
          ? { lat: destination.latitude, lng: destination.longitude }
          : { lat: 20.5937, lng: 78.9629 };

        const map = new Map(containerRef.current, {
          center,
          zoom: destination ? 12 : 5,
          disableDefaultUI: true,
          gestureHandling: 'cooperative',
        });

        setMapInstance(map);
      } catch {
        if (!cancelled) {
          setLoadError(
            'Unable to load Google Maps. Verify VITE_GOOGLE_MAPS_BROWSER_KEY.'
          );
        }
      }
    }

    initMap();
    return () => {
      cancelled = true;
    };
  }, []);

  const fitBounds = useCallback(() => {
    if (!mapInstance || !window.google?.maps) return;
    const bounds = new window.google.maps.LatLngBounds();
    let count = 0;

    if (destination) {
      bounds.extend({ lat: destination.latitude, lng: destination.longitude });
      count += 1;
    }
    places.forEach((p) => {
      if (p.latitude != null && p.longitude != null) {
        bounds.extend({ lat: p.latitude, lng: p.longitude });
        count += 1;
      }
    });

    if (count > 1) {
      mapInstance.fitBounds(bounds, { top: 44, right: 44, bottom: 44, left: 44 });
    } else if (count === 1 && destination) {
      mapInstance.setCenter({
        lat: destination.latitude,
        lng: destination.longitude,
      });
      mapInstance.setZoom(12);
    }
  }, [mapInstance, destination, places]);

  useEffect(() => {
    fitBounds();
  }, [fitBounds]);

  if (!isBrowserKeyConfigured) {
    return (
      <div className="relative">
        <LeafletFallbackMap
          center={
            destination
              ? { lat: destination.latitude, lng: destination.longitude }
              : null
          }
          markers={places
            .filter((p) => p.latitude != null && p.longitude != null)
            .map((place, idx) => ({
              id: place.placeId,
              latitude: place.latitude as number,
              longitude: place.longitude as number,
              title: place.name,
              label: `${idx + 1}`,
              highlighted: highlightedPlaceId === place.placeId,
              onClick: () => {
                setActiveMarkerPlace(place);
                onHighlightPlace(place.placeId);
              },
            }))}
          heightClassName="h-[440px] sm:h-[520px]"
          ariaLabel="Interactive discovery map"
        />
        {activeMarkerPlace && (
          <DiscoveryMapInfoCard
            place={activeMarkerPlace}
            onOpenDetails={onSelectPlaceDetails}
            onClose={() => {
              setActiveMarkerPlace(null);
              onHighlightPlace(null);
            }}
          />
        )}
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="flex min-h-[380px] flex-col items-center justify-center rounded-2xl border border-amber-200 bg-amber-50/70 p-6 text-center">
        <AlertCircle className="h-6 w-6 text-amber-700" />
        <p className="mt-2 text-sm font-medium text-amber-900">{loadError}</p>
      </div>
    );
  }

  return (
    <div className="relative overflow-hidden rounded-2xl border border-[#E8E6DF] bg-[#F0EEE8] shadow-xs">
      <div
        ref={containerRef}
        className="h-[440px] w-full sm:h-[520px]"
        aria-label="Interactive discovery map"
      />

      {mapInstance && (
        <>
          <DiscoveryMapControls
            onZoomIn={() => mapInstance.setZoom((mapInstance.getZoom() || 11) + 1)}
            onZoomOut={() => mapInstance.setZoom((mapInstance.getZoom() || 11) - 1)}
            onFitResults={fitBounds}
          />

          {places.map((place, idx) => (
            <DiscoveryMarker
              key={place.placeId}
              map={mapInstance}
              place={place}
              index={idx}
              isHighlighted={highlightedPlaceId === place.placeId}
              onClick={(p) => {
                setActiveMarkerPlace(p);
                onHighlightPlace(p.placeId);
              }}
            />
          ))}
        </>
      )}

      {activeMarkerPlace && (
        <DiscoveryMapInfoCard
          place={activeMarkerPlace}
          onOpenDetails={onSelectPlaceDetails}
          onClose={() => {
            setActiveMarkerPlace(null);
            onHighlightPlace(null);
          }}
        />
      )}
    </div>
  );
};
