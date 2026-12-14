export type DestinationCategory =
  | 'All'
  | 'Nature'
  | 'Adventure'
  | 'Historical'
  | 'Beaches'
  | 'Food and culture'
  | 'Shopping';

export type TransportOption = 'Train' | 'Bus' | 'Car' | 'Flight';
export type BudgetOption = 'Budget-friendly' | 'Moderate' | 'Premium';
export type TravelInterest =
  | 'Nature'
  | 'Adventure'
  | 'Historical places'
  | 'Food'
  | 'Shopping'
  | 'Photography'
  | 'Relaxation';

export interface Destination {
  id: string;
  slug: string;
  name: string;
  country: string;
  region: string;
  category: Exclude<DestinationCategory, 'All'>;
  shortDescription: string;
  longDescription: string;
  imageUrl: string;
  bestTime: string;
  budgetTier: BudgetOption;
  highlights: string[];
  featured?: boolean;
}

export interface TripPlanForm {
  origin: string;
  destination: string;
  departureDate: string;
  returnDate: string;
  travellers: number;
  transportPreference: TransportOption;
  budgetPreference: BudgetOption;
  interests: TravelInterest[];
}

export interface SampleTrip {
  id: string;
  title: string;
  origin: string;
  destination: string;
  country: string;
  departureDate: string;
  returnDate: string;
  travellers: number;
  transport: TransportOption;
  budgetTier: BudgetOption;
  status: 'Upcoming' | 'Draft' | 'Planning';
  imageUrl: string;
  days: number;
}

export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
  timestamp: string;
}

export interface HealthStatus {
  status: string;
  api_available: boolean;
  app_name: string;
  version: string;
  environment: string;
  database_configured: boolean;
  phase: string;
}
