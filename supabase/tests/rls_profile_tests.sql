-- =============================================================================
-- VEYRA Phase 2 RLS Verification Tests (Supabase SQL Editor / psql)
-- =============================================================================
-- Run inside a transaction so test data is rolled back cleanly.

BEGIN;

-- Create two test users in auth.users (triggers should auto-create profiles)
INSERT INTO auth.users (id, email, raw_user_meta_data)
VALUES
    ('11111111-1111-1111-1111-111111111111', 'user_a@veyra.test', '{"full_name": "Alice Travel"}'::jsonb),
    ('22222222-2222-2222-2222-222222222222', 'user_b@veyra.test', '{"full_name": "Bob Explorer"}'::jsonb)
ON CONFLICT (id) DO NOTHING;

-- Verify trigger created both profiles
DO $$
DECLARE
    cnt INTEGER;
BEGIN
    SELECT COUNT(*) INTO cnt FROM public.profiles
    WHERE id IN ('11111111-1111-1111-1111-111111111111', '22222222-2222-2222-2222-222222222222');
    ASSERT cnt = 2, 'Expected 2 auto-created profiles';
END $$;

-- 1. Test as unauthenticated (anon) -> must see 0 rows
SET LOCAL ROLE anon;
SELECT set_config('request.jwt.claim.sub', '', true);
DO $$
DECLARE
    cnt INTEGER;
BEGIN
    SELECT COUNT(*) INTO cnt FROM public.profiles;
    ASSERT cnt = 0, 'Unauthenticated user must not see any profiles';
END $$;

-- 2. Test as User A -> must see only User A's profile
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', true);
DO $$
DECLARE
    cnt INTEGER;
    other_cnt INTEGER;
BEGIN
    SELECT COUNT(*) INTO cnt FROM public.profiles;
    ASSERT cnt = 1, 'User A must see exactly 1 profile (own)';

    SELECT COUNT(*) INTO other_cnt FROM public.profiles
    WHERE id = '22222222-2222-2222-2222-222222222222';
    ASSERT other_cnt = 0, 'User A must not see User B profile';
END $$;

-- 3. User A updating own profile -> allowed
UPDATE public.profiles
SET full_name = 'Alice Updated'
WHERE id = '11111111-1111-1111-1111-111111111111';

-- 4. User A attempting to update User B's profile -> 0 rows affected
UPDATE public.profiles
SET full_name = 'Hacked Bob'
WHERE id = '22222222-2222-2222-2222-222222222222';

-- 5. User A attempting to insert a fake profile -> must fail with RLS error
DO $$
BEGIN
    INSERT INTO public.profiles (id, full_name)
    VALUES ('33333333-3333-3333-3333-333333333333', 'Fake User');
    RAISE EXCEPTION 'Expected RLS insert denial, but insert succeeded!';
EXCEPTION
    WHEN insufficient_privilege THEN
        NULL; -- Expected
END $$;

ROLLBACK;
