-- =============================================================================
-- VEYRA Phase 6 RLS Verification Tests for Travel Assistant Tables
-- =============================================================================

BEGIN;

INSERT INTO auth.users (id, email)
VALUES
    ('11111111-1111-1111-1111-111111111111', 'user_a@veyra.test'),
    ('22222222-2222-2222-2222-222222222222', 'user_b@veyra.test')
ON CONFLICT (id) DO NOTHING;

-- User A creates conversation, message, and proposal
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', true);

INSERT INTO public.travel_assistant_conversations (id, user_id, title)
VALUES ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '11111111-1111-1111-1111-111111111111', 'Hyderabad Trip');

INSERT INTO public.travel_assistant_messages (conversation_id, role, content)
VALUES ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'user', 'Make day 2 relaxed');

INSERT INTO public.travel_assistant_proposals (user_id, conversation_id, proposal_type, proposal_payload, itinerary_version_hash, expires_at)
VALUES ('11111111-1111-1111-1111-111111111111', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'day', '{"day": 2}'::jsonb, 'hash123', NOW() + INTERVAL '1 hour');

-- Switch to User B -> must see 0 conversations, 0 messages, 0 proposals
SELECT set_config('request.jwt.claim.sub', '22222222-2222-2222-2222-222222222222', true);

DO $$
DECLARE
    c_cnt INTEGER;
    m_cnt INTEGER;
    p_cnt INTEGER;
BEGIN
    SELECT COUNT(*) INTO c_cnt FROM public.travel_assistant_conversations;
    SELECT COUNT(*) INTO m_cnt FROM public.travel_assistant_messages;
    SELECT COUNT(*) INTO p_cnt FROM public.travel_assistant_proposals;
    ASSERT c_cnt = 0, 'User B must not see User A conversations';
    ASSERT m_cnt = 0, 'User B must not see User A messages';
    ASSERT p_cnt = 0, 'User B must not see User A proposals';
END $$;

-- User B attempting to insert message into User A conversation -> must fail
DO $$
BEGIN
    INSERT INTO public.travel_assistant_messages (conversation_id, role, content)
    VALUES ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'user', 'Unauthorized message');
    RAISE EXCEPTION 'Expected RLS denial on cross-user message insert';
EXCEPTION
    WHEN insufficient_privilege THEN
        NULL;
END $$;

ROLLBACK;
