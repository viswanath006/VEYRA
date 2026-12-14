import { publicApiClient } from './api';
import type { ApiResponse } from '../types';
import type { GeneratedItinerary } from '../types/itinerary';
import type { WeatherForecastResponse } from '../types/weather';

export const weatherService = {
  async getForecast(
    latitude: number,
    longitude: number,
    itinerary?: GeneratedItinerary | null
  ): Promise<WeatherForecastResponse> {
    const resp = await publicApiClient.post<ApiResponse<WeatherForecastResponse>>(
      '/weather/forecast',
      { latitude, longitude, itinerary: itinerary || undefined }
    );
    return resp.data.data;
  },
};
