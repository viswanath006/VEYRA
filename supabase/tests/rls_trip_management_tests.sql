-- =============================================================================
-- VEYRA Phase 8 RLS Verification Tests for Trip Management Tables
-- =============================================================================

BEGIN;

INSERT INTO auth.users (id, email)
VALUES
    ('11111111-1111-1111-1111-111111111111', 'user_a@veyra.test'),
    ('22222222-2222-2222-2222-222222222222', 'user_b@veyra.test')
ON CONFLICT (id) DO NOTHING;

-- User A creates a trip and child records
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', true);

INSERT INTO public.trips (id, user_id, title, destination_place_id, departure_date, return_date)
VALUES ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '11111111-1111-1111-1111-111111111111', 'Hyderabad Escape', 'ChIJx9Lr6tqZyzsRwvu8', '2026-12-20', '2026-12-22');

INSERT INTO public.trip_days (id, trip_id, day_number, trip_date, title)
VALUES ('cccccccc-cccc-cccc-cccc-cccccccccccc', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 1, '2026-12-20', 'Day 1');

INSERT INTO public.trip_notes (trip_id, title, content, created_by)
VALUES ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'Hotel Check-in', '2 PM', '11111111-1111-1111-1111-111111111111');

-- Anonymous user -> 0 rows
SET LOCAL ROLE anon;
DO $$
DECLARE cnt INTEGER;
BEGIN
    SELECT COUNT(*) INTO cnt FROM public.trips;
    ASSERT cnt = 0, 'Anon must see 0 trips';
END $$;

-- User B -> 0 rows across trips, days, notes
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '22222222-2222-2222-2222-222222222222', true);
DO $$
DECLARE t_cnt INTEGER; d_cnt INTEGER; n_cnt INTEGER;
BEGIN
    SELECT COUNT(*) INTO t_cnt FROM public.trips;
    SELECT COUNT(*) INTO d_cnt FROM public.trip_days;
    SELECT COUNT(*) INTO n_cnt FROM public.trip_notes;
    ASSERT t_cnt = 0 AND d_cnt = 0 AND n_cnt = 0, 'User B must not see User A trip records';
END $$;

ROLLBACK;
