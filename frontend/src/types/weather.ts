export interface CurrentWeather {
  temperatureC?: number | null;
  feelsLikeC?: number | null;
  humidityPercent?: number | null;
  windSpeedMps?: number | null;
  cloudCoverPercent?: number | null;
  condition?: string | null;
  description?: string | null;
  rainMm1h?: number | null;
}

export interface DailyForecast {
  date: string;
  tempMinC?: number | null;
  tempMaxC?: number | null;
  precipitationProbability?: number | null;
  rainMm?: number | null;
  condition?: string | null;
  description?: string | null;
}

export interface WeatherAlert {
  senderName?: string | null;
  event: string;
  startIso: string;
  endIso: string;
  description: string;
}

export interface WeatherActivityInsight {
  dayNumber: number;
  date: string;
  forecastAvailable: boolean;
  summary: string;
  conflicts: string[];
  recommendations: string[];
}

export interface WeatherForecastResponse {
  provider: string;
  latitude: number;
  longitude: number;
  timezone?: string | null;
  retrievedAt: string;
  current?: CurrentWeather | null;
  daily: DailyForecast[];
  alerts: WeatherAlert[];
  dayInsights: WeatherActivityInsight[];
}

export interface PackingItem {
  id: string;
  name: string;
  category: 'Clothing' | 'Travel Essentials' | 'Activity-Specific' | 'Weather-Specific';
  reason: string;
  packed: boolean;
  isCustom: boolean;
}

export interface PackingChecklistResponse {
  items: PackingItem[];
  totalCount: number;
}
