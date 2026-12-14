import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import { savedPlacesService } from '../services/savedPlacesService';

const GUEST_STORAGE_KEY = 'veyra_saved_place_ids';

function readGuestPlaceIds(): string[] {
  try {
    const raw = localStorage.getItem(GUEST_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

function writeGuestPlaceIds(ids: string[]) {
  try {
    localStorage.setItem(GUEST_STORAGE_KEY, JSON.stringify(ids));
  } catch {
    // Ignore storage errors
  }
}

export function useSavedPlaces() {
  const { isAuthenticated, user } = useAuth();
  const [savedPlaceIds, setSavedPlaceIds] = useState<string[]>(() =>
    readGuestPlaceIds()
  );
  const [loading, setLoading] = useState(false);

  // Sync guest favourites into Supabase when user signs in, then load server list
  useEffect(() => {
    let active = true;

    if (!isAuthenticated || !user) {
      setSavedPlaceIds(readGuestPlaceIds());
      return;
    }

    async function syncAndLoad() {
      setLoading(true);
      try {
        const guestIds = readGuestPlaceIds();
        if (guestIds.length > 0) {
          await Promise.allSettled(
            guestIds.map((pid) => savedPlacesService.savePlace(pid))
          );
          writeGuestPlaceIds([]);
        }
        const serverRows = await savedPlacesService.listSavedPlaces();
        if (active) {
          setSavedPlaceIds(serverRows.map((r) => r.place_id));
        }
      } catch {
        // Fallback to guest list if backend/DB is temporarily unavailable
        if (active) {
          setSavedPlaceIds(readGuestPlaceIds());
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    syncAndLoad();

    return () => {
      active = false;
    };
  }, [isAuthenticated, user?.id]);

  const isSaved = useCallback(
    (placeId: string) => savedPlaceIds.includes(placeId),
    [savedPlaceIds]
  );

  const toggleSavedPlace = useCallback(
    async (placeId: string) => {
      const currentlySaved = savedPlaceIds.includes(placeId);

      if (!isAuthenticated) {
        const next = currentlySaved
          ? savedPlaceIds.filter((id) => id !== placeId)
          : [placeId, ...savedPlaceIds];
        setSavedPlaceIds(next);
        writeGuestPlaceIds(next);
        toast.success(
          currentlySaved
            ? 'Removed from temporary favourites'
            : 'Saved locally (sign in to sync across devices)'
        );
        return;
      }

      // Optimistic update for authenticated user
      const prev = savedPlaceIds;
      const next = currentlySaved
        ? prev.filter((id) => id !== placeId)
        : [placeId, ...prev];
      setSavedPlaceIds(next);

      try {
        if (currentlySaved) {
          await savedPlacesService.removePlace(placeId);
          toast.success('Removed from Saved Places');
        } else {
          await savedPlacesService.savePlace(placeId);
          toast.success('Saved to your account');
        }
      } catch {
        setSavedPlaceIds(prev);
        toast.error('Unable to update Saved Places right now.');
      }
    },
    [savedPlaceIds, isAuthenticated]
  );

  return {
    savedPlaceIds,
    loading,
    isSaved,
    toggleSavedPlace,
  };
}
