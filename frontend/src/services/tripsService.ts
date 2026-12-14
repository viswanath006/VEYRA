import { protectedApiClient } from './api';
import type { ApiResponse } from '../types';
import type { GeneratedItinerary, TripBriefRequest } from '../types/itinerary';
import type {
  HydratedTripResponse,
  TripSummary,
  TripVersionRecord,
} from '../types/trips';

export const tripsService = {
  async listTrips(): Promise<TripSummary[]> {
    const resp = await protectedApiClient.get<ApiResponse<TripSummary[]>>('/trips');
    return resp.data.data || [];
  },

  async getTrip(tripId: string): Promise<HydratedTripResponse> {
    const resp = await protectedApiClient.get<ApiResponse<HydratedTripResponse>>(
      `/trips/${encodeURIComponent(tripId)}`
    );
    return resp.data.data;
  },

  async saveItinerary(payload: {
    trip_id?: string;
    title?: string;
    trip_brief: TripBriefRequest;
    itinerary: GeneratedItinerary;
    idempotency_key: string;
  }): Promise<HydratedTripResponse> {
    const url = payload.trip_id
      ? `/trips/${encodeURIComponent(payload.trip_id)}/save-itinerary`
      : '/trips/save-itinerary';
    const resp = await protectedApiClient.post<ApiResponse<HydratedTripResponse>>(
      url,
      payload
    );
    return resp.data.data;
  },

  async updateTrip(
    tripId: string,
    updates: Partial<Pick<TripSummary, 'title' | 'description' | 'traveller_count' | 'travel_pace'>>
  ): Promise<TripSummary> {
    const resp = await protectedApiClient.patch<ApiResponse<TripSummary>>(
      `/trips/${encodeURIComponent(tripId)}`,
      updates
    );
    return resp.data.data;
  },

  async duplicateTrip(tripId: string): Promise<TripSummary> {
    const resp = await protectedApiClient.post<ApiResponse<TripSummary>>(
      `/trips/${encodeURIComponent(tripId)}/duplicate`
    );
    return resp.data.data;
  },

  async archiveTrip(tripId: string): Promise<TripSummary> {
    const resp = await protectedApiClient.post<ApiResponse<TripSummary>>(
      `/trips/${encodeURIComponent(tripId)}/archive`
    );
    return resp.data.data;
  },

  async restoreTrip(tripId: string): Promise<TripSummary> {
    const resp = await protectedApiClient.post<ApiResponse<TripSummary>>(
      `/trips/${encodeURIComponent(tripId)}/restore`
    );
    return resp.data.data;
  },

  async deleteTrip(tripId: string): Promise<void> {
    await protectedApiClient.delete(`/trips/${encodeURIComponent(tripId)}`);
  },

  async getVersions(tripId: string): Promise<TripVersionRecord[]> {
    const resp = await protectedApiClient.get<ApiResponse<TripVersionRecord[]>>(
      `/trips/${encodeURIComponent(tripId)}/versions`
    );
    return resp.data.data || [];
  },
};
