import React, { useCallback, useEffect, useRef, useState } from 'react';
import { importLibrary, setOptions } from '@googlemaps/js-api-loader';
import { AlertCircle } from 'lucide-react';
import type { NormalizedRoute, SelectedLocation } from '../../types/maps';
import { LeafletFallbackMap, type FallbackMapMarker } from './LeafletFallbackMap';
import { MapControls } from './MapControls';
import { MapMarker } from './MapMarker';
import { RoutePolyline } from './RoutePolyline';

interface TravelMapProps {
  origin: SelectedLocation | null;
  destination: SelectedLocation | null;
  routes: NormalizedRoute[];
  selectedRouteId: string | null;
}

const browserKey = import.meta.env.VITE_GOOGLE_MAPS_BROWSER_KEY || '';
const isBrowserKeyConfigured = Boolean(
  browserKey && !browserKey.includes('your-google-maps')
);

let optionsInitialized = false;

export const TravelMap: React.FC<TravelMapProps> = ({
  origin,
  destination,
  routes,
  selectedRouteId,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [mapInstance, setMapInstance] = useState<google.maps.Map | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  const selectedRoute =
    routes.find((r) => r.routeId === selectedRouteId) || routes[0] || null;

  useEffect(() => {
    if (!isBrowserKeyConfigured || !containerRef.current) return;

    let cancelled = false;

    async function initMap() {
      try {
        if (!optionsInitialized) {
          setOptions({
            key: browserKey,
            v: 'weekly',
          });
          optionsInitialized = true;
        }

        const { Map } = (await importLibrary('maps')) as google.maps.MapsLibrary;
        await importLibrary('geometry');

        if (cancelled || !containerRef.current) return;

        const center = origin
          ? { lat: origin.latitude, lng: origin.longitude }
          : { lat: 20.5937, lng: 78.9629 }; // Neutral default center

        const map = new Map(containerRef.current, {
          center,
          zoom: origin ? 8 : 4,
          disableDefaultUI: true,
          gestureHandling: 'cooperative',
          styles: [
            {
              featureType: 'poi',
              stylers: [{ visibility: 'simplified' }],
            },
          ],
        });

        setMapInstance(map);
      } catch {
        if (!cancelled) {
          setLoadError(
            'Unable to load Google Maps. Check VITE_GOOGLE_MAPS_BROWSER_KEY and HTTP referrer restrictions.'
          );
        }
      }
    }

    initMap();

    return () => {
      cancelled = true;
    };
  }, []);

  const handleFitRoute = useCallback(() => {
    if (!mapInstance || !window.google?.maps) return;

    const bounds = new window.google.maps.LatLngBounds();
    let hasPoints = false;

    if (
      selectedRoute?.encodedPolyline &&
      window.google.maps.geometry?.encoding
    ) {
      const path = window.google.maps.geometry.encoding.decodePath(
        selectedRoute.encodedPolyline
      );
      path.forEach((pt) => {
        bounds.extend(pt);
        hasPoints = true;
      });
    } else {
      if (origin) {
        bounds.extend({ lat: origin.latitude, lng: origin.longitude });
        hasPoints = true;
      }
      if (destination) {
        bounds.extend({ lat: destination.latitude, lng: destination.longitude });
        hasPoints = true;
      }
    }

    if (hasPoints) {
      mapInstance.fitBounds(bounds, { top: 48, right: 48, bottom: 48, left: 48 });
    }
  }, [mapInstance, origin, destination, selectedRoute]);

  useEffect(() => {
    handleFitRoute();
  }, [handleFitRoute]);

  if (!isBrowserKeyConfigured) {
    const fallbackMarkers: FallbackMapMarker[] = [];
    if (origin) {
      fallbackMarkers.push({
        id: 'origin',
        latitude: origin.latitude,
        longitude: origin.longitude,
        title: `Origin: ${origin.name}`,
        label: 'A',
      });
    }
    if (destination) {
      fallbackMarkers.push({
        id: 'destination',
        latitude: destination.latitude,
        longitude: destination.longitude,
        title: `Destination: ${destination.name}`,
        label: 'B',
        highlighted: true,
      });
    }

    return (
      <LeafletFallbackMap
        center={
          origin
            ? { lat: origin.latitude, lng: origin.longitude }
            : destination
            ? { lat: destination.latitude, lng: destination.longitude }
            : null
        }
        encodedPolyline={selectedRoute?.encodedPolyline || null}
        markers={fallbackMarkers}
        heightClassName="h-[360px] sm:h-[420px]"
        ariaLabel="Interactive travel route map"
      />
    );
  }

  if (loadError) {
    return (
      <div className="flex min-h-[340px] flex-col items-center justify-center rounded-2xl border border-amber-200 bg-amber-50/70 p-6 text-center">
        <AlertCircle className="h-6 w-6 text-amber-700" />
        <p className="mt-2 text-sm font-medium text-amber-900">{loadError}</p>
      </div>
    );
  }

  // Intermediate leg waypoints (when multi-leg routes exist)
  const intermediateWaypoints =
    selectedRoute?.legs
      .slice(0, -1)
      .map((leg) => leg.endLocation)
      .filter((loc): loc is NonNullable<typeof loc> => Boolean(loc)) || [];

  return (
    <div className="relative overflow-hidden rounded-2xl border border-[#E8E6DF] bg-[#F0EEE8] shadow-xs">
      <div
        ref={containerRef}
        className="h-[360px] w-full sm:h-[420px]"
        aria-label="Interactive travel route map"
      />

      {mapInstance && (
        <>
          <MapControls
            onZoomIn={() => mapInstance.setZoom((mapInstance.getZoom() || 8) + 1)}
            onZoomOut={() => mapInstance.setZoom((mapInstance.getZoom() || 8) - 1)}
            onFitRoute={handleFitRoute}
          />

          <MapMarker
            map={mapInstance}
            position={
              origin ? { lat: origin.latitude, lng: origin.longitude } : null
            }
            title={`Origin: ${origin?.name || ''}`}
            label="A"
          />

          <MapMarker
            map={mapInstance}
            position={
              destination
                ? { lat: destination.latitude, lng: destination.longitude }
                : null
            }
            title={`Destination: ${destination?.name || ''}`}
            label="B"
          />

          {intermediateWaypoints.map((wp, idx) => (
            <MapMarker
              key={`${wp.latitude}-${wp.longitude}-${idx}`}
              map={mapInstance}
              position={{ lat: wp.latitude, lng: wp.longitude }}
              title={`Waypoint ${idx + 1}`}
              label={`${idx + 1}`}
            />
          ))}

          {/* Render unselected alternative polylines first */}
          {routes
            .filter((r) => r.routeId !== selectedRoute?.routeId)
            .map((r) => (
              <RoutePolyline
                key={r.routeId}
                map={mapInstance}
                encodedPolyline={r.encodedPolyline}
                isSelected={false}
                fitBounds={false}
              />
            ))}

          {/* Render selected route polyline on top */}
          {selectedRoute && (
            <RoutePolyline
              key={selectedRoute.routeId}
              map={mapInstance}
              encodedPolyline={selectedRoute.encodedPolyline}
              isSelected
              fitBounds
            />
          )}
        </>
      )}

      {selectedRoute && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E8E6DF] bg-white px-4 py-2.5 text-xs text-[#777A72]">
          <span className="font-medium text-[#20231F]">
            {selectedRoute.summary ||
              `${selectedRoute.requestedMode.toUpperCase()} Route`}
          </span>
          <span>
            {selectedRoute.distanceKilometers !== null &&
            selectedRoute.distanceKilometers !== undefined
              ? `${selectedRoute.distanceKilometers} km`
              : 'Distance N/A'}{' '}
            · {selectedRoute.durationFormatted || 'Duration N/A'}
          </span>
        </div>
      )}
    </div>
  );
};
