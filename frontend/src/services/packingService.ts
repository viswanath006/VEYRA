import { protectedApiClient } from './api';
import type { ApiResponse } from '../types';
import type { GeneratedItinerary } from '../types/itinerary';
import type {
  PackingChecklistResponse,
  WeatherForecastResponse,
} from '../types/weather';

export const packingService = {
  async generate(payload: {
    durationDays: number;
    transportMode: string;
    interests: string[];
    weatherSummary?: WeatherForecastResponse | null;
    itinerary?: GeneratedItinerary | null;
  }): Promise<PackingChecklistResponse> {
    const resp = await protectedApiClient.post<
      ApiResponse<PackingChecklistResponse>
    >('/packing/generate', payload);
    return resp.data.data;
  },
};
