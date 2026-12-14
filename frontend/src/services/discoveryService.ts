import { AxiosError } from 'axios';
import { publicApiClient } from './api';
import type { ApiResponse } from '../types';
import type {
  CategoryDefinition,
  DiscoveryCategoryId,
  DiscoverySearchResponse,
  Place,
} from '../types/discovery';

function extractError(error: unknown, fallback: string): string {
  if (error instanceof AxiosError) {
    const data = error.response?.data as { message?: string } | undefined;
    if (data?.message) return data.message;
  }
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}

export interface SearchPlacesParams {
  category?: DiscoveryCategoryId;
  query?: string;
  destinationName?: string;
  lat?: number;
  lng?: number;
  radius?: number;
  pageToken?: string;
}

export const discoveryService = {
  async getCategories(): Promise<CategoryDefinition[]> {
    try {
      const resp = await publicApiClient.get<ApiResponse<CategoryDefinition[]>>(
        '/discovery/categories'
      );
      return resp.data.data || [];
    } catch {
      return [];
    }
  },

  async searchPlaces(
    params: SearchPlacesParams,
    signal?: AbortSignal
  ): Promise<DiscoverySearchResponse> {
    try {
      const resp = await publicApiClient.get<ApiResponse<DiscoverySearchResponse>>(
        '/discovery/search',
        {
          params: {
            category: params.category || 'all',
            query: params.query || undefined,
            destination_name: params.destinationName || undefined,
            lat: params.lat,
            lng: params.lng,
            radius: params.radius || 15000,
            page_token: params.pageToken || undefined,
          },
          signal,
        }
      );
      return resp.data.data;
    } catch (error) {
      if (error instanceof AxiosError && error.code === 'ERR_CANCELED') {
        throw error;
      }
      throw new Error(extractError(error, 'Unable to discover places right now.'));
    }
  },

  async getPlaceDetails(placeId: string, signal?: AbortSignal): Promise<Place> {
    try {
      const resp = await publicApiClient.get<ApiResponse<Place>>(
        `/discovery/places/${encodeURIComponent(placeId)}`,
        { signal }
      );
      return resp.data.data;
    } catch (error) {
      throw new Error(extractError(error, 'Unable to load place details.'));
    }
  },
};
