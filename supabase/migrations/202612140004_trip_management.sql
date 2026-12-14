-- =============================================================================
-- VEYRA Phase 8 Migration: Persistent Trip Management, Notes, Documents, Sharing
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- A. trips
CREATE TABLE IF NOT EXISTS public.trips (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    description TEXT,
    origin_place_id TEXT,
    destination_place_id TEXT NOT NULL,
    departure_date DATE NOT NULL,
    return_date DATE NOT NULL,
    destination_timezone TEXT NOT NULL DEFAULT 'UTC',
    traveller_count INTEGER NOT NULL DEFAULT 1 CHECK (traveller_count > 0),
    intercity_transport TEXT NOT NULL DEFAULT 'train',
    local_transport TEXT NOT NULL DEFAULT 'mixed',
    budget_preference TEXT NOT NULL DEFAULT 'Moderate',
    budget_target NUMERIC CHECK (budget_target IS NULL OR budget_target >= 0),
    budget_currency TEXT NOT NULL DEFAULT 'INR',
    travel_pace TEXT NOT NULL DEFAULT 'balanced',
    travel_interests JSONB NOT NULL DEFAULT '[]'::jsonb,
    trip_preferences JSONB NOT NULL DEFAULT '{}'::jsonb,
    status TEXT NOT NULL DEFAULT 'planned' CHECK (status IN ('draft', 'planned', 'ongoing', 'completed', 'archived')),
    itinerary_version INTEGER NOT NULL DEFAULT 1 CHECK (itinerary_version >= 1),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    archived_at TIMESTAMPTZ,
    CONSTRAINT trips_valid_dates CHECK (return_date >= departure_date)
);

CREATE INDEX IF NOT EXISTS idx_trips_user_id ON public.trips(user_id, updated_at DESC);

-- B. trip_days
CREATE TABLE IF NOT EXISTS public.trip_days (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    trip_id UUID NOT NULL REFERENCES public.trips(id) ON DELETE CASCADE,
    day_number INTEGER NOT NULL CHECK (day_number > 0),
    trip_date DATE NOT NULL,
    title TEXT NOT NULL DEFAULT '',
    theme TEXT NOT NULL DEFAULT '',
    user_notes TEXT NOT NULL DEFAULT '',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT trip_days_unique_day UNIQUE (trip_id, day_number)
);

-- C. trip_activities (stores only permitted Google place_id + user-authored fields)
CREATE TABLE IF NOT EXISTS public.trip_activities (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    trip_day_id UUID NOT NULL REFERENCES public.trip_days(id) ON DELETE CASCADE,
    place_id TEXT,
    activity_type TEXT NOT NULL DEFAULT 'sightseeing',
    user_title TEXT,
    user_notes TEXT NOT NULL DEFAULT '',
    preferred_time_window TEXT,
    user_selected_time_start TIME,
    user_selected_time_end TIME,
    display_order INTEGER NOT NULL DEFAULT 0,
    is_user_added BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_trip_activities_day ON public.trip_activities(trip_day_id, display_order);

-- D. trip_versions
CREATE TABLE IF NOT EXISTS public.trip_versions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    trip_id UUID NOT NULL REFERENCES public.trips(id) ON DELETE CASCADE,
    version_number INTEGER NOT NULL CHECK (version_number >= 1),
    version_label TEXT NOT NULL,
    change_summary TEXT NOT NULL DEFAULT '',
    user_action TEXT NOT NULL DEFAULT 'save',
    created_by UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT trip_versions_unique UNIQUE (trip_id, version_number)
);

-- E. trip_expenses
CREATE TABLE IF NOT EXISTS public.trip_expenses (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    trip_id UUID NOT NULL REFERENCES public.trips(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    category TEXT NOT NULL,
    amount NUMERIC(12, 2) NOT NULL CHECK (amount >= 0),
    currency TEXT NOT NULL DEFAULT 'INR',
    expense_date DATE NOT NULL,
    payer_label TEXT NOT NULL DEFAULT 'Me',
    notes TEXT NOT NULL DEFAULT '',
    source_type TEXT NOT NULL DEFAULT 'user_entered',
    created_by UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_trip_expenses_trip ON public.trip_expenses(trip_id, expense_date DESC);

-- F. trip_packing_items
CREATE TABLE IF NOT EXISTS public.trip_packing_items (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    trip_id UUID NOT NULL REFERENCES public.trips(id) ON DELETE CASCADE,
    category TEXT NOT NULL,
    item_name TEXT NOT NULL,
    is_packed BOOLEAN NOT NULL DEFAULT FALSE,
    is_custom BOOLEAN NOT NULL DEFAULT FALSE,
    display_order INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- G. trip_notes
CREATE TABLE IF NOT EXISTS public.trip_notes (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    trip_id UUID NOT NULL REFERENCES public.trips(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    content TEXT NOT NULL DEFAULT '',
    note_type TEXT NOT NULL DEFAULT 'general',
    created_by UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- H. trip_attachments (metadata only; bytes live in private Supabase Storage)
CREATE TABLE IF NOT EXISTS public.trip_attachments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    trip_id UUID NOT NULL REFERENCES public.trips(id) ON DELETE CASCADE,
    file_name TEXT NOT NULL,
    storage_path TEXT NOT NULL UNIQUE,
    content_type TEXT NOT NULL,
    file_size_bytes BIGINT NOT NULL CHECK (file_size_bytes > 0),
    attachment_type TEXT NOT NULL DEFAULT 'document',
    created_by UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- I. trip_share_links (stores only SHA-256 hash of bearer token)
CREATE TABLE IF NOT EXISTS public.trip_share_links (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    trip_id UUID NOT NULL REFERENCES public.trips(id) ON DELETE CASCADE,
    created_by UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    token_hash TEXT NOT NULL UNIQUE,
    include_itinerary BOOLEAN NOT NULL DEFAULT TRUE,
    include_budget BOOLEAN NOT NULL DEFAULT FALSE,
    include_notes BOOLEAN NOT NULL DEFAULT FALSE,
    expires_at TIMESTAMPTZ,
    revoked_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Link Phase 6 conversations optionally to a saved trip
ALTER TABLE public.travel_assistant_conversations
    ADD COLUMN IF NOT EXISTS trip_id UUID REFERENCES public.trips(id) ON DELETE SET NULL;

-- Enable RLS on all trip tables
ALTER TABLE public.trips ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.trip_days ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.trip_activities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.trip_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.trip_expenses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.trip_packing_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.trip_notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.trip_attachments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.trip_share_links ENABLE ROW LEVEL SECURITY;

-- Policies for trips
CREATE POLICY "Users manage own trips" ON public.trips
    FOR ALL TO authenticated
    USING ((SELECT auth.uid()) = user_id)
    WITH CHECK ((SELECT auth.uid()) = user_id);

-- Parent-owned EXISTS policies for child tables
CREATE POLICY "Users manage own trip_days" ON public.trip_days
    FOR ALL TO authenticated
    USING (EXISTS (SELECT 1 FROM public.trips t WHERE t.id = trip_id AND t.user_id = (SELECT auth.uid())))
    WITH CHECK (EXISTS (SELECT 1 FROM public.trips t WHERE t.id = trip_id AND t.user_id = (SELECT auth.uid())));

CREATE POLICY "Users manage own trip_activities" ON public.trip_activities
    FOR ALL TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.trip_days d
            JOIN public.trips t ON t.id = d.trip_id
            WHERE d.id = trip_day_id AND t.user_id = (SELECT auth.uid())
        )
    )
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.trip_days d
            JOIN public.trips t ON t.id = d.trip_id
            WHERE d.id = trip_day_id AND t.user_id = (SELECT auth.uid())
        )
    );

CREATE POLICY "Users manage own trip_versions" ON public.trip_versions
    FOR ALL TO authenticated
    USING (EXISTS (SELECT 1 FROM public.trips t WHERE t.id = trip_id AND t.user_id = (SELECT auth.uid())))
    WITH CHECK (EXISTS (SELECT 1 FROM public.trips t WHERE t.id = trip_id AND t.user_id = (SELECT auth.uid())));

CREATE POLICY "Users manage own trip_expenses" ON public.trip_expenses
    FOR ALL TO authenticated
    USING (EXISTS (SELECT 1 FROM public.trips t WHERE t.id = trip_id AND t.user_id = (SELECT auth.uid())))
    WITH CHECK (EXISTS (SELECT 1 FROM public.trips t WHERE t.id = trip_id AND t.user_id = (SELECT auth.uid())));

CREATE POLICY "Users manage own trip_packing_items" ON public.trip_packing_items
    FOR ALL TO authenticated
    USING (EXISTS (SELECT 1 FROM public.trips t WHERE t.id = trip_id AND t.user_id = (SELECT auth.uid())))
    WITH CHECK (EXISTS (SELECT 1 FROM public.trips t WHERE t.id = trip_id AND t.user_id = (SELECT auth.uid())));

CREATE POLICY "Users manage own trip_notes" ON public.trip_notes
    FOR ALL TO authenticated
    USING (EXISTS (SELECT 1 FROM public.trips t WHERE t.id = trip_id AND t.user_id = (SELECT auth.uid())))
    WITH CHECK (EXISTS (SELECT 1 FROM public.trips t WHERE t.id = trip_id AND t.user_id = (SELECT auth.uid())));

CREATE POLICY "Users manage own trip_attachments" ON public.trip_attachments
    FOR ALL TO authenticated
    USING (EXISTS (SELECT 1 FROM public.trips t WHERE t.id = trip_id AND t.user_id = (SELECT auth.uid())))
    WITH CHECK (EXISTS (SELECT 1 FROM public.trips t WHERE t.id = trip_id AND t.user_id = (SELECT auth.uid())));

CREATE POLICY "Users manage own trip_share_links" ON public.trip_share_links
    FOR ALL TO authenticated
    USING (EXISTS (SELECT 1 FROM public.trips t WHERE t.id = trip_id AND t.user_id = (SELECT auth.uid())))
    WITH CHECK (EXISTS (SELECT 1 FROM public.trips t WHERE t.id = trip_id AND t.user_id = (SELECT auth.uid())));

-- Private Storage Bucket for Trip Documents
INSERT INTO storage.buckets (id, name, public)
VALUES ('veyra-trip-documents', 'veyra-trip-documents', FALSE)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Users manage own trip documents in storage"
ON storage.objects FOR ALL TO authenticated
USING (
    bucket_id = 'veyra-trip-documents'
    AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
)
WITH CHECK (
    bucket_id = 'veyra-trip-documents'
    AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
);
