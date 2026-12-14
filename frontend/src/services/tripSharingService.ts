import { protectedApiClient, publicApiClient } from './api';
import type { ApiResponse } from '../types';
import type {
  ShareLinkCreateResponse,
  ShareLinkRecord,
  SharedTripPublicResponse,
} from '../types/trips';

export const tripSharingService = {
  async listLinks(tripId: string): Promise<ShareLinkRecord[]> {
    const resp = await protectedApiClient.get<ApiResponse<ShareLinkRecord[]>>(
      `/trips/${encodeURIComponent(tripId)}/share`
    );
    return resp.data.data || [];
  },

  async createLink(
    tripId: string,
    payload: {
      include_itinerary: boolean;
      include_budget: boolean;
      include_notes: boolean;
      expires_in_hours?: number;
    }
  ): Promise<ShareLinkCreateResponse> {
    const resp = await protectedApiClient.post<ApiResponse<ShareLinkCreateResponse>>(
      `/trips/${encodeURIComponent(tripId)}/share`,
      payload
    );
    return resp.data.data;
  },

  async revokeLink(tripId: string, shareId: string): Promise<ShareLinkRecord> {
    const resp = await protectedApiClient.delete<ApiResponse<ShareLinkRecord>>(
      `/trips/${encodeURIComponent(tripId)}/share/${encodeURIComponent(shareId)}`
    );
    return resp.data.data;
  },

  async viewSharedTrip(token: string): Promise<SharedTripPublicResponse> {
    const resp = await publicApiClient.get<ApiResponse<SharedTripPublicResponse>>(
      `/shared/trip/${encodeURIComponent(token)}`
    );
    return resp.data.data;
  },
};
