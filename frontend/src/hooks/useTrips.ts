import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { tripsService } from '../services/tripsService';
import type { TripSummary } from '../types/trips';

export function useTrips() {
  const [trips, setTrips] = useState<TripSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await tripsService.listTrips();
      setTrips(data);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to load saved trips.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const duplicateTrip = useCallback(async (tripId: string) => {
    const copy = await tripsService.duplicateTrip(tripId);
    setTrips((prev) => [copy, ...prev]);
    toast.success('Trip duplicated.');
  }, []);

  const archiveTrip = useCallback(async (tripId: string) => {
    const updated = await tripsService.archiveTrip(tripId);
    setTrips((prev) => prev.map((t) => (t.id === tripId ? updated : t)));
    toast.success('Trip archived.');
  }, []);

  const restoreTrip = useCallback(async (tripId: string) => {
    const updated = await tripsService.restoreTrip(tripId);
    setTrips((prev) => prev.map((t) => (t.id === tripId ? updated : t)));
    toast.success('Trip restored.');
  }, []);

  const deleteTrip = useCallback(async (tripId: string) => {
    await tripsService.deleteTrip(tripId);
    setTrips((prev) => prev.filter((t) => t.id !== tripId));
    toast.success('Trip deleted.');
  }, []);

  return {
    trips,
    loading,
    error,
    refresh,
    duplicateTrip,
    archiveTrip,
    restoreTrip,
    deleteTrip,
  };
}
