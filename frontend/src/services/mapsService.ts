import { AxiosError } from 'axios';
import { publicApiClient } from './api';
import type { ApiResponse } from '../types';
import type { PlaceSuggestion, SelectedLocation } from '../types/maps';

function extractApiError(error: unknown, fallback: string): string {
  if (error instanceof AxiosError) {
    const data = error.response?.data as { message?: string } | undefined;
    if (data?.message) return data.message;
  }
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}

export const mapsService = {
  async autocomplete(
    query: string,
    sessionToken: string,
    signal?: AbortSignal
  ): Promise<PlaceSuggestion[]> {
    try {
      const response = await publicApiClient.get<ApiResponse<PlaceSuggestion[]>>(
        '/places/autocomplete',
        {
          params: { q: query, session_token: sessionToken },
          signal,
        }
      );
      return response.data.data || [];
    } catch (error) {
      if (error instanceof AxiosError && error.code === 'ERR_CANCELED') {
        throw error;
      }
      throw new Error(extractApiError(error, 'Unable to search locations right now.'));
    }
  },

  async getPlaceDetails(
    placeId: string,
    sessionToken?: string,
    signal?: AbortSignal
  ): Promise<SelectedLocation> {
    try {
      const response = await publicApiClient.get<ApiResponse<SelectedLocation>>(
        `/places/${encodeURIComponent(placeId)}`,
        {
          params: sessionToken ? { session_token: sessionToken } : undefined,
          signal,
        }
      );
      return response.data.data;
    } catch (error) {
      throw new Error(extractApiError(error, 'Unable to load location coordinates.'));
    }
  },
};
