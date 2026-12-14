import { useCallback, useEffect, useState } from 'react';
import { tripsService } from '../services/tripsService';
import type { HydratedTripResponse } from '../types/trips';

export function useSavedTrip(tripId: string | undefined) {
  const [data, setData] = useState<HydratedTripResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!tripId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const hydrated = await tripsService.getTrip(tripId);
      setData(hydrated);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to load trip details.'
      );
    } finally {
      setLoading(false);
    }
  }, [tripId]);

  useEffect(() => {
    load();
  }, [load]);

  return { data, setData, loading, error, reload: load };
}
