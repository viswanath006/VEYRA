import { useCallback, useMemo, useRef, useState } from 'react';
import { discoveryService } from '../services/discoveryService';
import type {
  DiscoveryCategoryId,
  DiscoveryFilterState,
  Place,
} from '../types/discovery';
import type { SelectedLocation } from '../types/maps';

export function haversineDistanceKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

const INITIAL_FILTERS: DiscoveryFilterState = {
  category: 'all',
  minRating: 0,
  maxDistanceKm: null,
  priceLevel: '',
  keyword: '',
  sortBy: 'relevance',
};

export function useDiscovery() {
  const [selectedDestination, setSelectedDestination] =
    useState<SelectedLocation | null>(null);
  const [generalQuery, setGeneralQuery] = useState('');
  const [filters, setFilters] = useState<DiscoveryFilterState>(INITIAL_FILTERS);

  const [places, setPlaces] = useState<Place[]>([]);
  const [localFinds, setLocalFinds] = useState<Place[]>([]);
  const [nextPageToken, setNextPageToken] = useState<string | null>(null);
  const [hasSearched, setHasSearched] = useState(false);

  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const abortRef = useRef<AbortController | null>(null);

  const runSearch = useCallback(
    async (opts?: {
      destination?: SelectedLocation | null;
      query?: string;
      category?: DiscoveryCategoryId;
      pageToken?: string;
      append?: boolean;
    }) => {
      const dest =
        opts && 'destination' in opts ? opts.destination : selectedDestination;
      const query =
        opts && 'query' in opts ? opts.query ?? '' : generalQuery;
      const category = opts?.category ?? filters.category;
      const append = Boolean(opts?.append);

      if (!dest && !query.trim()) {
        setError('Select a destination or enter a search query to discover places.');
        return;
      }

      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      if (append) {
        setLoadingMore(true);
      } else {
        setLoading(true);
      }
      setError(null);

      try {
        const res = await discoveryService.searchPlaces(
          {
            category,
            query: query.trim() || undefined,
            destinationName: dest?.name,
            lat: dest?.latitude,
            lng: dest?.longitude,
            radius: filters.maxDistanceKm
              ? filters.maxDistanceKm * 1000
              : 15000,
            pageToken: opts?.pageToken,
          },
          controller.signal
        );

        setHasSearched(true);
        setNextPageToken(res.nextPageToken || null);

        if (append) {
          setPlaces((prev) => {
            const seen = new Set(prev.map((p) => p.placeId));
            const uniqueNew = res.places.filter((p) => !seen.has(p.placeId));
            return [...prev, ...uniqueNew];
          });
        } else {
          setPlaces(res.places);
          setLocalFinds(res.localFinds || []);
        }
      } catch (err) {
        if (err instanceof Error && err.name === 'CanceledError') return;
        setError(
          err instanceof Error
            ? err.message
            : 'Unable to discover places right now.'
        );
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [selectedDestination, generalQuery, filters.category, filters.maxDistanceKm]
  );

  const resetAll = useCallback(() => {
    setFilters(INITIAL_FILTERS);
    setGeneralQuery('');
    setError(null);
  }, []);

  const filteredPlaces = useMemo(() => {
    const kw = filters.keyword.trim().toLowerCase();

    const list = places.filter((p) => {
      if (filters.minRating > 0) {
        // Never treat missing rating as 0 or passing
        if (p.rating === null || p.rating === undefined || p.rating < filters.minRating) {
          return false;
        }
      }
      if (filters.priceLevel) {
        if (p.priceLevel !== filters.priceLevel) return false;
      }
      if (
        filters.maxDistanceKm &&
        selectedDestination &&
        p.latitude !== null &&
        p.latitude !== undefined &&
        p.longitude !== null &&
        p.longitude !== undefined
      ) {
        const dist = haversineDistanceKm(
          selectedDestination.latitude,
          selectedDestination.longitude,
          p.latitude,
          p.longitude
        );
        if (dist > filters.maxDistanceKm) return false;
      }
      if (kw) {
        const hay = `${p.name} ${p.formattedAddress || ''} ${
          p.primaryTypeDisplayName || ''
        }`.toLowerCase();
        if (!hay.includes(kw)) return false;
      }
      return true;
    });

    if (filters.sortBy === 'rating') {
      return [...list].sort((a, b) => (b.rating ?? -1) - (a.rating ?? -1));
    }

    if (filters.sortBy === 'distance' && selectedDestination) {
      return [...list].sort((a, b) => {
        const distA =
          a.latitude != null && a.longitude != null
            ? haversineDistanceKm(
                selectedDestination.latitude,
                selectedDestination.longitude,
                a.latitude,
                a.longitude
              )
            : Number.MAX_SAFE_INTEGER;
        const distB =
          b.latitude != null && b.longitude != null
            ? haversineDistanceKm(
                selectedDestination.latitude,
                selectedDestination.longitude,
                b.latitude,
                b.longitude
              )
            : Number.MAX_SAFE_INTEGER;
        return distA - distB;
      });
    }

    return list;
  }, [places, filters, selectedDestination]);

  return {
    selectedDestination,
    setSelectedDestination,
    generalQuery,
    setGeneralQuery,
    filters,
    setFilters,
    places,
    filteredPlaces,
    localFinds,
    nextPageToken,
    hasSearched,
    loading,
    loadingMore,
    error,
    runSearch,
    resetAll,
  };
}
