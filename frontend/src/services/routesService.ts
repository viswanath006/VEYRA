import { AxiosError } from 'axios';
import { publicApiClient } from './api';
import type { ApiResponse } from '../types';
import type {
  ModeComparisonResult,
  NormalizedRoute,
  RouteCompareRequest,
  RouteComputeRequest,
} from '../types/maps';

function extractApiError(error: unknown, fallback: string): string {
  if (error instanceof AxiosError) {
    const data = error.response?.data as { message?: string } | undefined;
    if (data?.message) return data.message;
  }
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}

export const routesService = {
  async computeRoute(
    payload: RouteComputeRequest,
    signal?: AbortSignal
  ): Promise<NormalizedRoute[]> {
    try {
      const response = await publicApiClient.post<ApiResponse<NormalizedRoute[]>>(
        '/routes/compute',
        payload,
        { signal }
      );
      return response.data.data || [];
    } catch (error) {
      if (error instanceof AxiosError && error.code === 'ERR_CANCELED') {
        throw error;
      }
      throw new Error(extractApiError(error, 'Unable to calculate route right now.'));
    }
  },

  async compareModes(
    payload: RouteCompareRequest,
    signal?: AbortSignal
  ): Promise<ModeComparisonResult[]> {
    try {
      const response = await publicApiClient.post<ApiResponse<ModeComparisonResult[]>>(
        '/routes/compare',
        payload,
        { signal }
      );
      return response.data.data || [];
    } catch (error) {
      if (error instanceof AxiosError && error.code === 'ERR_CANCELED') {
        throw error;
      }
      throw new Error(extractApiError(error, 'Unable to compare transport modes right now.'));
    }
  },
};
