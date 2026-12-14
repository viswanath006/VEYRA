import type { BudgetOption } from './index';
import type { Place } from './discovery';
import type { SelectedLocation, UserTransportMode } from './maps';

export type TravelPace = 'relaxed' | 'balanced' | 'packed';
export type LocalTransportMode = 'walking' | 'public_transit' | 'car_taxi' | 'mixed';
export type IndoorOutdoorPreference = 'balanced' | 'indoor' | 'outdoor';
export type StylePreference = 'balanced' | 'family' | 'adventure';

export interface TripBriefRequest {
  origin: SelectedLocation;
  destination: SelectedLocation;
  departureDate: string;
  returnDate: string;
  travellers: number;
  intercityTransport: UserTransportMode;
  localTransport: LocalTransportMode;
  budgetPreference: BudgetOption;
  interests: string[];
  travelPace: TravelPace;
  sightseeingStartTime: string;
  sightseeingEndTime: string;
  stayLocation?: SelectedLocation | null;
  foodPreferences?: string;
  indoorOutdoorPreference: IndoorOutdoorPreference;
  familyOrAdventure: StylePreference;
  mustIncludePlaceIds: string[];
  excludePlaceIds: string[];
  intercityDepartureTime?: string;
  intercityDurationSeconds?: number;
}

export interface ScheduledTravelLeg {
  fromPlaceId?: string | null;
  fromName: string;
  toPlaceId: string;
  toName: string;
  travelMode: string;
  distanceMeters?: number | null;
  distanceKilometers?: number | null;
  durationSeconds?: number | null;
  durationFormatted?: string | null;
  status: 'available' | 'unavailable';
  note?: string | null;
}

export interface ScheduledActivity {
  activityId: string;
  placeId: string;
  place: Place;
  startTime: string;
  endTime: string;
  estimatedVisitDurationMinutes: number;
  reasonForSelection: string;
  priority: 'must_see' | 'recommended' | 'optional';
  openingHoursStatus: 'verified_open' | 'unverified' | 'conflict_warning';
  openingHoursNote?: string | null;
  travelFromPrevious?: ScheduledTravelLeg | null;
}

export interface ScheduledBreak {
  type: 'lunch' | 'dinner' | 'rest';
  label: string;
  startTime: string;
  endTime: string;
  durationMinutes: number;
}

export interface ScheduledDay {
  dayNumber: number;
  date: string;
  weekday: string;
  theme: string;
  summary: string;
  startTime: string;
  endTime: string;
  isArrivalDay: boolean;
  isDepartureDay: boolean;
  activities: ScheduledActivity[];
  breaks: ScheduledBreak[];
  dailyDistanceKilometers?: number | null;
  warnings: string[];
}

export interface ItineraryValidationReport {
  isFeasible: boolean;
  qualityScore: number;
  errors: string[];
  warnings: string[];
  correctionsApplied: string[];
}

export interface GeneratedItinerary {
  itineraryId: string;
  requestId: string;
  destinationName: string;
  originName: string;
  departureDate: string;
  returnDate: string;
  durationDays: number;
  travellers: number;
  intercityTransport: UserTransportMode;
  localTransport: LocalTransportMode;
  budgetPreference: BudgetOption;
  travelPace: TravelPace;
  overviewSummary: string;
  days: ScheduledDay[];
  recommendations: string[];
  warnings: string[];
  validation: ItineraryValidationReport;
  provider: string;
  generatedAt: string;
  isConfirmedBooking: boolean;
}

export interface ItineraryReviseRequest {
  existingItinerary: GeneratedItinerary;
  tripBrief: TripBriefRequest;
  scope: 'full' | 'day' | 'activity_remove' | 'activity_replace' | 'preferences';
  targetDayNumber?: number;
  removePlaceId?: string;
  replacePlaceId?: string;
  replacementPlaceId?: string;
  instruction?: string;
}
