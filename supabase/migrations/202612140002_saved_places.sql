-- =============================================================================
-- VEYRA Phase 4 Migration: Saved Places (Place IDs only) & Row Level Security
-- =============================================================================
-- Stores only user_id and Google place_id to comply with Google Places policies.
-- Never stores restricted Google Places content (names, photos, ratings, etc.).

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

CREATE TABLE IF NOT EXISTS public.saved_places (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    place_id TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT saved_places_user_place_unique UNIQUE (user_id, place_id)
);

CREATE INDEX IF NOT EXISTS idx_saved_places_user_id ON public.saved_places(user_id);

-- Enable Row Level Security
ALTER TABLE public.saved_places ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can read own saved places" ON public.saved_places;
DROP POLICY IF EXISTS "Users can insert own saved places" ON public.saved_places;
DROP POLICY IF EXISTS "Users can delete own saved places" ON public.saved_places;

CREATE POLICY "Users can read own saved places"
    ON public.saved_places
    FOR SELECT
    TO authenticated
    USING ((SELECT auth.uid()) = user_id);

CREATE POLICY "Users can insert own saved places"
    ON public.saved_places
    FOR INSERT
    TO authenticated
    WITH CHECK ((SELECT auth.uid()) = user_id);

CREATE POLICY "Users can delete own saved places"
    ON public.saved_places
    FOR DELETE
    TO authenticated
    USING ((SELECT auth.uid()) = user_id);
