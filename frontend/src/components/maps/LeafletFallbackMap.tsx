import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

export interface FallbackMapMarker {
  id: string;
  latitude: number;
  longitude: number;
  title: string;
  label?: string;
  highlighted?: boolean;
  onClick?: () => void;
}

interface LeafletFallbackMapProps {
  center?: { lat: number; lng: number } | null;
  encodedPolyline?: string | null;
  markers: FallbackMapMarker[];
  heightClassName?: string;
  ariaLabel?: string;
}

function decodeEncodedPolyline(encoded: string): [number, number][] {
  const points: [number, number][] = [];
  let index = 0;
  let lat = 0;
  let lng = 0;

  while (index < encoded.length) {
    let shift = 0;
    let result = 0;
    let b: number;
    do {
      b = encoded.charCodeAt(index++) - 63;
      result |= (b & 0x1f) << shift;
      shift += 5;
    } while (b >= 0x20);
    lat += result & 1 ? ~(result >> 1) : result >> 1;

    shift = 0;
    result = 0;
    do {
      b = encoded.charCodeAt(index++) - 63;
      result |= (b & 0x1f) << shift;
      shift += 5;
    } while (b >= 0x20);
    lng += result & 1 ? ~(result >> 1) : result >> 1;

    points.push([lat / 1e5, lng / 1e5]);
  }
  return points;
}

export const LeafletFallbackMap: React.FC<LeafletFallbackMapProps> = ({
  center,
  encodedPolyline,
  markers,
  heightClassName = 'h-[360px] sm:h-[420px]',
  ariaLabel = 'Interactive OpenStreetMap view',
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const initialCenter: [number, number] = center
      ? [center.lat, center.lng]
      : [20.5937, 78.9629];

    const map = L.map(containerRef.current, {
      center: initialCenter,
      zoom: center ? 8 : 5,
      zoomControl: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);

    const group = L.layerGroup().addTo(map);
    mapRef.current = map;
    layerGroupRef.current = group;

    return () => {
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const group = layerGroupRef.current;
    if (!map || !group) return;

    group.clearLayers();
    const bounds = L.latLngBounds([]);

    if (encodedPolyline) {
      const pts = decodeEncodedPolyline(encodedPolyline);
      if (pts.length > 0) {
        L.polyline(pts, {
          color: '#20231F',
          weight: 4.5,
          opacity: 0.85,
        }).addTo(group);
        pts.forEach((pt) => bounds.extend(pt));
      }
    }

    markers.forEach((m) => {
      const icon = L.divIcon({
        className: 'veyra-leaflet-pin',
        html: `<div style="display:flex;align-items:center;justify-content:center;width:28px;height:28px;border-radius:9999px;background:${
          m.highlighted ? '#8B9B78' : '#20231F'
        };color:#FAF9F6;font-size:11px;font-weight:700;border:2px solid #FFFFFF;box-shadow:0 2px 6px rgba(0,0,0,0.28);">${
          m.label || '•'
        }</div>`,
        iconSize: [28, 28],
        iconAnchor: [14, 14],
      });

      const marker = L.marker([m.latitude, m.longitude], { icon }).addTo(group);
      marker.bindTooltip(m.title, { direction: 'top', offset: [0, -10] });
      if (m.onClick) {
        marker.on('click', m.onClick);
      }
      bounds.extend([m.latitude, m.longitude]);
    });

    if (bounds.isValid()) {
      map.fitBounds(bounds, { padding: [36, 36], maxZoom: 14 });
    } else if (center) {
      map.setView([center.lat, center.lng], 10);
    }
  }, [center?.lat, center?.lng, encodedPolyline, markers]);

  return (
    <div className="relative overflow-hidden rounded-2xl border border-[#E8E6DF] bg-[#F0EEE8] shadow-xs">
      <div
        ref={containerRef}
        className={`w-full ${heightClassName}`}
        aria-label={ariaLabel}
      />
    </div>
  );
};
