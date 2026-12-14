import { useCallback, useState } from 'react';
import toast from 'react-hot-toast';
import { tripPackingService } from '../services/tripPackingService';
import type { TripPackingItemRecord } from '../types/trips';

export function useTripPacking(
  tripId: string,
  initial: TripPackingItemRecord[] = []
) {
  const [items, setItems] = useState<TripPackingItemRecord[]>(initial);

  const addItem = useCallback(
    async (category: string, item_name: string) => {
      const created = await tripPackingService.add(tripId, {
        category,
        item_name,
        is_custom: true,
      });
      setItems((prev) => [...prev, created]);
      toast.success('Item added.');
    },
    [tripId]
  );

  const toggleItem = useCallback(
    async (itemId: string, nextPacked: boolean) => {
      const updated = await tripPackingService.toggle(tripId, itemId, nextPacked);
      setItems((prev) => prev.map((i) => (i.id === itemId ? updated : i)));
    },
    [tripId]
  );

  const removeItem = useCallback(
    async (itemId: string) => {
      await tripPackingService.remove(tripId, itemId);
      setItems((prev) => prev.filter((i) => i.id !== itemId));
    },
    [tripId]
  );

  return { items, setItems, addItem, toggleItem, removeItem };
}
