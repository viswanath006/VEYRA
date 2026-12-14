import type { Place } from './discovery';

export type TripStatus = 'draft' | 'planned' | 'ongoing' | 'completed' | 'archived';

export interface TripSummary {
  id: string;
  title: string;
  description?: string | null;
  origin_place_id?: string | null;
  destination_place_id: string;
  destination_display_name?: string | null;
  departure_date: string;
  return_date: string;
  duration_days: number;
  destination_timezone: string;
  traveller_count: number;
  intercity_transport: string;
  local_transport: string;
  budget_preference: string;
  budget_target?: string | number | null;
  budget_currency: string;
  travel_pace: string;
  travel_interests: string[];
  status: TripStatus;
  itinerary_version: number;
  created_at: string;
  updated_at: string;
  archived_at?: string | null;
}

export interface HydratedTripActivity {
  id: string;
  place_id?: string | null;
  activity_type: string;
  user_title?: string | null;
  user_notes: string;
  preferred_time_window?: string | null;
  user_selected_time_start?: string | null;
  user_selected_time_end?: string | null;
  display_order: number;
  is_user_added: boolean;
  place?: Place | null;
  provider_status: 'resolved' | 'unavailable' | 'custom';
}

export interface HydratedTripDay {
  id: string;
  day_number: number;
  trip_date: string;
  title: string;
  theme: string;
  user_notes: string;
  activities: HydratedTripActivity[];
}

export interface TripVersionRecord {
  id: string;
  trip_id: string;
  version_number: number;
  version_label: string;
  change_summary: string;
  user_action: string;
  created_at: string;
}

export interface TripExpenseRecord {
  id: string;
  trip_id: string;
  title: string;
  category: string;
  amount: string | number;
  currency: string;
  expense_date: string;
  payer_label: string;
  notes: string;
  source_type: string;
  created_at: string;
  updated_at: string;
}

export interface TripPackingItemRecord {
  id: string;
  trip_id: string;
  category: string;
  item_name: string;
  is_packed: boolean;
  is_custom: boolean;
  display_order: number;
}

export interface TripNoteRecord {
  id: string;
  trip_id: string;
  title: string;
  content: string;
  note_type: string;
  created_at: string;
  updated_at: string;
}

export interface TripAttachmentRecord {
  id: string;
  trip_id: string;
  file_name: string;
  content_type: string;
  file_size_bytes: number;
  attachment_type: string;
  created_at: string;
}

export interface ShareLinkRecord {
  id: string;
  trip_id: string;
  include_itinerary: boolean;
  include_budget: boolean;
  include_notes: boolean;
  expires_at?: string | null;
  revoked_at?: string | null;
  created_at: string;
}

export interface ShareLinkCreateResponse {
  share: ShareLinkRecord;
  share_token: string;
}

export interface SharedTripPublicResponse {
  title: string;
  description?: string | null;
  departure_date: string;
  return_date: string;
  duration_days: number;
  traveller_count: number;
  intercity_transport: string;
  local_transport: string;
  destination_display_name?: string | null;
  days: HydratedTripDay[];
  budget_currency?: string | null;
  budget_target?: string | number | null;
  notes: TripNoteRecord[];
}

export interface HydratedTripResponse {
  trip: TripSummary;
  destination_place?: Place | null;
  days: HydratedTripDay[];
  versions: TripVersionRecord[];
  expenses: TripExpenseRecord[];
  packing_items: TripPackingItemRecord[];
  notes: TripNoteRecord[];
  attachments: TripAttachmentRecord[];
}
