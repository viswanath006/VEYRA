import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';

const STORAGE_KEY = 'veyra_favourite_destinations';
const DEFAULT_FAVOURITES = ['dest-kyoto', 'dest-amalfi', 'dest-banff'];

export function useFavourites() {
  const [favourites, setFavourites] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : DEFAULT_FAVOURITES;
    } catch {
      return DEFAULT_FAVOURITES;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(favourites));
    } catch {
      // Ignore storage errors in restricted environments
    }
  }, [favourites]);

  const toggleFavourite = useCallback((id: string) => {
    setFavourites((prev) => {
      const exists = prev.includes(id);
      const next = exists ? prev.filter((item) => item !== id) : [...prev, id];
      toast.success(
        exists ? 'Removed from saved destinations' : 'Saved to your favourites'
      );
      return next;
    });
  }, []);

  const isFavourite = useCallback(
    (id: string) => favourites.includes(id),
    [favourites]
  );

  return { favourites, toggleFavourite, isFavourite };
}
