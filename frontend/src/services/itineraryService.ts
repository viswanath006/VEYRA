import { AxiosError } from 'axios';
import { protectedApiClient } from './api';
import type { ApiResponse } from '../types';
import type {
  GeneratedItinerary,
  ItineraryReviseRequest,
  ItineraryValidationReport,
  TripBriefRequest,
} from '../types/itinerary';

function extractError(error: unknown, fallback: string): string {
  if (error instanceof AxiosError) {
    const data = error.response?.data as { message?: string } | undefined;
    if (data?.message) return data.message;
  }
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}

export const itineraryService = {
  async generate(
    brief: TripBriefRequest,
    signal?: AbortSignal
  ): Promise<GeneratedItinerary> {
    try {
      const resp = await protectedApiClient.post<ApiResponse<GeneratedItinerary>>(
        '/itineraries/generate',
        brief,
        { signal, timeout: 60000 }
      );
      return resp.data.data;
    } catch (error) {
      if (error instanceof AxiosError && error.code === 'ERR_CANCELED') {
        throw error;
      }
      throw new Error(extractError(error, 'Unable to generate itinerary right now.'));
    }
  },

  async revise(
    payload: ItineraryReviseRequest,
    signal?: AbortSignal
  ): Promise<GeneratedItinerary> {
    try {
      const resp = await protectedApiClient.post<ApiResponse<GeneratedItinerary>>(
        '/itineraries/revise',
        payload,
        { signal, timeout: 60000 }
      );
      return resp.data.data;
    } catch (error) {
      throw new Error(extractError(error, 'Unable to revise itinerary right now.'));
    }
  },

  async validate(
    itinerary: GeneratedItinerary,
    tripBrief: TripBriefRequest
  ): Promise<ItineraryValidationReport> {
    try {
      const resp = await protectedApiClient.post<
        ApiResponse<ItineraryValidationReport>
      >('/itineraries/validate', { itinerary, tripBrief });
      return resp.data.data;
    } catch (error) {
      throw new Error(extractError(error, 'Unable to validate itinerary.'));
    }
  },
};
