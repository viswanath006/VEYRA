import React, { useCallback, useEffect, useRef, useState } from 'react';
import { importLibrary, setOptions } from '@googlemaps/js-api-loader';
import { AlertCircle, Map as MapIcon } from 'lucide-react';
import type { ScheduledDay } from '../../types/itinerary';
import { DiscoveryMapControls } from '../discovery/DiscoveryMapControls';
import { MapMarker } from '../maps/MapMarker';

interface ItineraryMapProps {
  day: ScheduledDay;
  selectedActivityId: string | null;
}

const browserKey = import.meta.env.VITE_GOOGLE_MAPS_BROWSER_KEY || '';
const isBrowserKeyConfigured = Boolean(
  browserKey && !browserKey.includes('your-google-maps')
);

let optionsInitialized = false;

export const ItineraryMap: React.FC<ItineraryMapProps> = ({
  day,
  selectedActivityId,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [mapInstance, setMapInstance] = useState<google.maps.Map | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    if (!isBrowserKeyConfigured || !containerRef.current) return;

    let cancelled = false;
    async function init() {
      try {
        if (!optionsInitialized) {
          setOptions({ key: browserKey, v: 'weekly' });
          optionsInitialized = true;
        }
        const { Map } = (await importLibrary('maps')) as google.maps.MapsLibrary;
        if (cancelled || !containerRef.current) return;

        const firstWithCoords = day.activities.find(
          (a) => a.place.latitude != null && a.place.longitude != null
        );
        const center = firstWithCoords
          ? {
              lat: firstWithCoords.place.latitude!,
              lng: firstWithCoords.place.longitude!,
            }
          : { lat: 20.5937, lng: 78.9629 };

        const map = new Map(containerRef.current, {
          center,
          zoom: 12,
          disableDefaultUI: true,
          gestureHandling: 'cooperative',
        });
        setMapInstance(map);
      } catch {
        if (!cancelled) {
          setLoadError(
            'Unable to load Google Maps. Check VITE_GOOGLE_MAPS_BROWSER_KEY.'
          );
        }
      }
    }
    init();
    return () => {
      cancelled = true;
    };
  }, []);

  const fitDayBounds = useCallback(() => {
    if (!mapInstance || !window.google?.maps) return;
    const bounds = new window.google.maps.LatLngBounds();
    let count = 0;

    day.activities.forEach((act) => {
      if (act.place.latitude != null && act.place.longitude != null) {
        bounds.extend({ lat: act.place.latitude, lng: act.place.longitude });
        count += 1;
      }
    });

    if (count > 1) {
      mapInstance.fitBounds(bounds, { top: 44, right: 44, bottom: 44, left: 44 });
    } else if (count === 1) {
      const only = day.activities.find(
        (a) => a.place.latitude != null && a.place.longitude != null
      );
      if (only) {
        mapInstance.setCenter({
          lat: only.place.latitude!,
          lng: only.place.longitude!,
        });
        mapInstance.setZoom(13);
      }
    }
  }, [mapInstance, day]);

  useEffect(() => {
    fitDayBounds();
  }, [fitDayBounds]);

  // Pan to selected activity when clicked in timeline
  useEffect(() => {
    if (!mapInstance || !selectedActivityId) return;
    const act = day.activities.find((a) => a.activityId === selectedActivityId);
    if (act && act.place.latitude != null && act.place.longitude != null) {
      mapInstance.panTo({
        lat: act.place.latitude,
        lng: act.place.longitude,
      });
    }
  }, [mapInstance, selectedActivityId, day]);

  if (!isBrowserKeyConfigured) {
    return (
      <div className="flex min-h-[360px] flex-col items-center justify-center rounded-2xl border border-[#E8E6DF] bg-[#F0EEE8]/65 p-6 text-center">
        <div className="flex h-11 w-11 items-center justify-center rounded-full bg-white text-[#8B9B78] shadow-xs">
          <MapIcon className="h-5 w-5" />
        </div>
        <h3 className="mt-3 font-serif text-lg font-semibold text-[#20231F]">
          Day {day.dayNumber} Map Ready for Browser Key
        </h3>
        <p className="mt-1.5 max-w-md text-xs text-[#777A72]">
          Add <code className="rounded bg-white px-1.5 py-0.5">VITE_GOOGLE_MAPS_BROWSER_KEY</code> to{' '}
          <code className="rounded bg-white px-1.5 py-0.5">frontend/.env</code> to display numbered
          day-wise attraction markers.
        </p>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="flex min-h-[360px] flex-col items-center justify-center rounded-2xl border border-amber-200 bg-amber-50/70 p-6 text-center">
        <AlertCircle className="h-6 w-6 text-amber-700" />
        <p className="mt-2 text-sm font-medium text-amber-900">{loadError}</p>
      </div>
    );
  }

  return (
    <div className="relative overflow-hidden rounded-2xl border border-[#E8E6DF] bg-[#F0EEE8] shadow-xs">
      <div
        ref={containerRef}
        className="h-[380px] w-full sm:h-[460px]"
        aria-label={`Day ${day.dayNumber} itinerary map`}
      />

      {mapInstance && (
        <>
          <DiscoveryMapControls
            onZoomIn={() => mapInstance.setZoom((mapInstance.getZoom() || 12) + 1)}
            onZoomOut={() => mapInstance.setZoom((mapInstance.getZoom() || 12) - 1)}
            onFitResults={fitDayBounds}
          />

          {day.activities.map((act, idx) =>
            act.place.latitude != null && act.place.longitude != null ? (
              <MapMarker
                key={act.activityId}
                map={mapInstance}
                position={{
                  lat: act.place.latitude,
                  lng: act.place.longitude,
                }}
                title={`${idx + 1}. ${act.place.name} (${act.startTime})`}
                label={String(idx + 1)}
              />
            ) : null
          )}
        </>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E8E6DF] bg-white px-4 py-2.5 text-xs text-[#777A72]">
        <span className="font-medium text-[#20231F]">
          Day {day.dayNumber} · {day.activities.length}{' '}
          {day.activities.length === 1 ? 'stop' : 'stops'}
        </span>
        <span>
          {day.dailyDistanceKilometers !== null &&
          day.dailyDistanceKilometers !== undefined
            ? `Est. intra-city distance: ${day.dailyDistanceKilometers} km`
            : 'Verify local transit timings'}
        </span>
      </div>
    </div>
  );
};
