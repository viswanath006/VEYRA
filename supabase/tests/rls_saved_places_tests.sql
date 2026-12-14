-- =============================================================================
-- VEYRA Phase 4 RLS Verification Tests for saved_places
-- =============================================================================

BEGIN;

INSERT INTO auth.users (id, email)
VALUES
    ('11111111-1111-1111-1111-111111111111', 'user_a@veyra.test'),
    ('22222222-2222-2222-2222-222222222222', 'user_b@veyra.test')
ON CONFLICT (id) DO NOTHING;

-- Insert saved place as User A
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', true);

INSERT INTO public.saved_places (user_id, place_id)
VALUES ('11111111-1111-1111-1111-111111111111', 'ChIJwe1EZjDG5zsRaYxkjY_tpF0');

-- User A attempting to insert for User B -> must fail
DO $$
BEGIN
    INSERT INTO public.saved_places (user_id, place_id)
    VALUES ('22222222-2222-2222-2222-222222222222', 'ChIJARFGzyg6wjsR3G2C9t6L9pE');
    RAISE EXCEPTION 'Expected RLS insert denial for another user';
EXCEPTION
    WHEN insufficient_privilege THEN
        NULL;
END $$;

-- Switch to User B -> must see 0 rows and cannot delete User A's saved place
SELECT set_config('request.jwt.claim.sub', '22222222-2222-2222-2222-222222222222', true);
DO $$
DECLARE
    cnt INTEGER;
BEGIN
    SELECT COUNT(*) INTO cnt FROM public.saved_places;
    ASSERT cnt = 0, 'User B must not see User A saved places';
END $$;

DELETE FROM public.saved_places WHERE user_id = '11111111-1111-1111-1111-111111111111';

-- Switch back to User A -> record still exists
SELECT set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', true);
DO $$
DECLARE
    cnt INTEGER;
BEGIN
    SELECT COUNT(*) INTO cnt FROM public.saved_places;
    ASSERT cnt = 1, 'User A saved place must not be deleted by User B';
END $$;

ROLLBACK;
