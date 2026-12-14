export type UserTransportMode = 'car' | 'bus' | 'train';

export interface SelectedLocation {
  placeId: string;
  name: string;
  formattedAddress: string;
  latitude: number;
  longitude: number;
}

export interface PlaceSuggestion {
  placeId: string;
  name: string;
  formattedAddress: string;
  secondaryText?: string | null;
}

export interface RouteModifiersInput {
  avoidTolls?: boolean;
  avoidHighways?: boolean;
  avoidFerries?: boolean;
}

export interface TransitLineInfo {
  name?: string | null;
  shortName?: string | null;
  vehicleType?: string | null;
  vehicleName?: string | null;
  agencyName?: string | null;
}

export interface TransitStepDetails {
  departureStop?: string | null;
  arrivalStop?: string | null;
  departureTime?: string | null;
  arrivalTime?: string | null;
  stopCount?: number | null;
  headsign?: string | null;
  line?: TransitLineInfo | null;
}

export interface RouteStep {
  stepIndex: number;
  travelMode: string;
  instruction?: string | null;
  distanceMeters?: number | null;
  durationSeconds?: number | null;
  durationFormatted?: string | null;
  transitDetails?: TransitStepDetails | null;
}

export interface LocationCoordinate {
  latitude: number;
  longitude: number;
}

export interface RouteLeg {
  legIndex: number;
  distanceMeters?: number | null;
  distanceKilometers?: number | null;
  durationSeconds?: number | null;
  durationFormatted?: string | null;
  staticDurationSeconds?: number | null;
  startLocation?: LocationCoordinate | null;
  endLocation?: LocationCoordinate | null;
  steps: RouteStep[];
}

export interface TransitDetailsSummary {
  transfers: number;
  walkingSegments: number;
  transitSegments: number;
  boardingStop?: string | null;
  arrivalStop?: string | null;
  vehicleTypes: string[];
  isMixedTransit: boolean;
}

export interface NormalizedRoute {
  routeId: string;
  travelMode: string;
  requestedMode: UserTransportMode;
  effectiveTransitType?: 'bus' | 'train' | 'mixed_public_transit' | null;
  isScheduleBased: boolean;
  scheduleNotice?: string | null;
  summary?: string | null;
  distanceMeters?: number | null;
  distanceKilometers?: number | null;
  durationSeconds?: number | null;
  durationFormatted?: string | null;
  staticDurationSeconds?: number | null;
  encodedPolyline?: string | null;
  legs: RouteLeg[];
  steps: RouteStep[];
  departureTime?: string | null;
  arrivalTime?: string | null;
  transitDetails?: TransitDetailsSummary | null;
  provider: string;
  computedAt: string;
}

export interface ModeComparisonResult {
  mode: UserTransportMode;
  status: 'available' | 'unavailable' | 'unsupported';
  message?: string | null;
  isScheduleBased: boolean;
  scheduleNotice?: string | null;
  routes: NormalizedRoute[];
}

export interface RouteComputeRequest {
  origin: SelectedLocation;
  destination: SelectedLocation;
  mode: UserTransportMode;
  departureTime?: string;
  routeModifiers?: RouteModifiersInput;
  includeAlternatives?: boolean;
}

export interface RouteCompareRequest {
  origin: SelectedLocation;
  destination: SelectedLocation;
  requestedModes: UserTransportMode[];
  departureTime?: string;
  routeModifiers?: RouteModifiersInput;
}
