import { protectedApiClient } from './api';
import type { ApiResponse } from '../types';
import type { TripPackingItemRecord } from '../types/trips';

export const tripPackingService = {
  async list(tripId: string): Promise<TripPackingItemRecord[]> {
    const resp = await protectedApiClient.get<ApiResponse<TripPackingItemRecord[]>>(
      `/trips/${encodeURIComponent(tripId)}/packing`
    );
    return resp.data.data || [];
  },

  async add(
    tripId: string,
    payload: { category: string; item_name: string; is_custom?: boolean }
  ): Promise<TripPackingItemRecord> {
    const resp = await protectedApiClient.post<ApiResponse<TripPackingItemRecord>>(
      `/trips/${encodeURIComponent(tripId)}/packing`,
      payload
    );
    return resp.data.data;
  },

  async toggle(
    tripId: string,
    itemId: string,
    is_packed: boolean
  ): Promise<TripPackingItemRecord> {
    const resp = await protectedApiClient.patch<ApiResponse<TripPackingItemRecord>>(
      `/trips/${encodeURIComponent(tripId)}/packing/${encodeURIComponent(itemId)}`,
      { is_packed }
    );
    return resp.data.data;
  },

  async remove(tripId: string, itemId: string): Promise<void> {
    await protectedApiClient.delete(
      `/trips/${encodeURIComponent(tripId)}/packing/${encodeURIComponent(itemId)}`
    );
  },
};
