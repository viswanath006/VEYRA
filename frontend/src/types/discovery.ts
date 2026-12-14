export type DiscoveryCategoryId =
  | 'all'
  | 'nature'
  | 'adventure'
  | 'historical'
  | 'beaches'
  | 'food_and_culture'
  | 'shopping';

export interface PhotoAttribution {
  displayName?: string | null;
  uri?: string | null;
  photoUri?: string | null;
}

export interface PlacePhotoRef {
  name: string;
  widthPx?: number | null;
  heightPx?: number | null;
  proxyUrl: string;
  authorAttributions: PhotoAttribution[];
}

export interface OpeningHoursInfo {
  openNow?: boolean | null;
  weekdayDescriptions: string[];
  nextOpenTime?: string | null;
  nextCloseTime?: string | null;
}

export interface Place {
  placeId: string;
  name: string;
  formattedAddress?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  primaryType?: string | null;
  primaryTypeDisplayName?: string | null;
  veyraCategory?: string | null;
  types: string[];
  rating?: number | null;
  userRatingCount?: number | null;
  priceLevel?: string | null;
  businessStatus?: string | null;
  editorialSummary?: string | null;
  currentOpeningHours?: OpeningHoursInfo | null;
  regularOpeningHours?: OpeningHoursInfo | null;
  openingHoursDescription?: string | null;
  websiteUri?: string | null;
  googleMapsUri?: string | null;
  photos: PlacePhotoRef[];
  provider: string;
  dataRetrievedAt: string;
}

export interface CategoryDefinition {
  id: DiscoveryCategoryId;
  label: string;
  description: string;
  includedTypes: string[];
}

export interface DiscoverySearchResponse {
  places: Place[];
  localFinds: Place[];
  nextPageToken?: string | null;
  appliedCategory: DiscoveryCategoryId;
  searchMethod: 'nearby' | 'text';
}

export type DiscoverySortOption = 'relevance' | 'rating' | 'distance';

export interface DiscoveryFilterState {
  category: DiscoveryCategoryId;
  minRating: number;
  maxDistanceKm: number | null;
  priceLevel: string;
  keyword: string;
  sortBy: DiscoverySortOption;
}
