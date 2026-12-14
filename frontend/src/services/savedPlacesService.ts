import { protectedApiClient } from './api';
import type { ApiResponse } from '../types';
import type { SavedPlaceRecord } from '../types/savedPlaces';

export const savedPlacesService = {
  async listSavedPlaces(): Promise<SavedPlaceRecord[]> {
    const resp = await protectedApiClient.get<ApiResponse<SavedPlaceRecord[]>>(
      '/saved-places'
    );
    return resp.data.data || [];
  },

  async savePlace(placeId: string): Promise<SavedPlaceRecord> {
    const resp = await protectedApiClient.post<ApiResponse<SavedPlaceRecord>>(
      '/saved-places',
      { place_id: placeId }
    );
    return resp.data.data;
  },

  async removePlace(placeId: string): Promise<void> {
    await protectedApiClient.delete(
      `/saved-places/${encodeURIComponent(placeId)}`
    );
  },
};
