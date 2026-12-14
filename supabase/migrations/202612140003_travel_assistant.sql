-- =============================================================================
-- VEYRA Phase 6 Migration: AI Travel Assistant Conversations, Messages & Proposals
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. Conversations
CREATE TABLE IF NOT EXISTS public.travel_assistant_conversations (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    title TEXT NOT NULL DEFAULT 'New Travel Conversation',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_ta_conversations_user_id
    ON public.travel_assistant_conversations(user_id, updated_at DESC);

-- 2. Messages
CREATE TABLE IF NOT EXISTS public.travel_assistant_messages (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    conversation_id UUID NOT NULL REFERENCES public.travel_assistant_conversations(id) ON DELETE CASCADE,
    role TEXT NOT NULL CHECK (role IN ('user', 'assistant')),
    content TEXT NOT NULL,
    message_status TEXT NOT NULL DEFAULT 'completed' CHECK (message_status IN ('completed', 'error', 'cancelled')),
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_ta_messages_conversation_id
    ON public.travel_assistant_messages(conversation_id, created_at ASC);

-- 3. Proposals (stores only change summaries & place IDs, never bulk Google Places dumps)
CREATE TABLE IF NOT EXISTS public.travel_assistant_proposals (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    conversation_id UUID NOT NULL REFERENCES public.travel_assistant_conversations(id) ON DELETE CASCADE,
    proposal_type TEXT NOT NULL,
    proposal_payload JSONB NOT NULL,
    itinerary_version_hash TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'applied', 'discarded', 'expired', 'rejected')),
    expires_at TIMESTAMPTZ NOT NULL,
    applied_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_ta_proposals_conversation_id
    ON public.travel_assistant_proposals(conversation_id, created_at DESC);

-- Auto-update conversation updated_at
CREATE OR REPLACE FUNCTION public.handle_ta_conversation_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_ta_conversation_updated ON public.travel_assistant_conversations;
CREATE TRIGGER on_ta_conversation_updated
    BEFORE UPDATE ON public.travel_assistant_conversations
    FOR EACH ROW
    EXECUTE FUNCTION public.handle_ta_conversation_updated_at();

-- Enable Row Level Security
ALTER TABLE public.travel_assistant_conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.travel_assistant_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.travel_assistant_proposals ENABLE ROW LEVEL SECURITY;

-- Conversations Policies
DROP POLICY IF EXISTS "Users can create own conversations" ON public.travel_assistant_conversations;
DROP POLICY IF EXISTS "Users can read own conversations" ON public.travel_assistant_conversations;
DROP POLICY IF EXISTS "Users can update own conversations" ON public.travel_assistant_conversations;
DROP POLICY IF EXISTS "Users can delete own conversations" ON public.travel_assistant_conversations;

CREATE POLICY "Users can create own conversations"
    ON public.travel_assistant_conversations FOR INSERT TO authenticated
    WITH CHECK ((SELECT auth.uid()) = user_id);

CREATE POLICY "Users can read own conversations"
    ON public.travel_assistant_conversations FOR SELECT TO authenticated
    USING ((SELECT auth.uid()) = user_id);

CREATE POLICY "Users can update own conversations"
    ON public.travel_assistant_conversations FOR UPDATE TO authenticated
    USING ((SELECT auth.uid()) = user_id)
    WITH CHECK ((SELECT auth.uid()) = user_id);

CREATE POLICY "Users can delete own conversations"
    ON public.travel_assistant_conversations FOR DELETE TO authenticated
    USING ((SELECT auth.uid()) = user_id);

-- Messages Policies (scoped by parent conversation ownership)
DROP POLICY IF EXISTS "Users can read own conversation messages" ON public.travel_assistant_messages;
DROP POLICY IF EXISTS "Users can insert own conversation messages" ON public.travel_assistant_messages;

CREATE POLICY "Users can read own conversation messages"
    ON public.travel_assistant_messages FOR SELECT TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.travel_assistant_conversations c
            WHERE c.id = conversation_id AND c.user_id = (SELECT auth.uid())
        )
    );

CREATE POLICY "Users can insert own conversation messages"
    ON public.travel_assistant_messages FOR INSERT TO authenticated
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.travel_assistant_conversations c
            WHERE c.id = conversation_id AND c.user_id = (SELECT auth.uid())
        )
    );

-- Proposals Policies
DROP POLICY IF EXISTS "Users can read own proposals" ON public.travel_assistant_proposals;
DROP POLICY IF EXISTS "Users can create own proposals" ON public.travel_assistant_proposals;
DROP POLICY IF EXISTS "Users can update own proposals" ON public.travel_assistant_proposals;

CREATE POLICY "Users can read own proposals"
    ON public.travel_assistant_proposals FOR SELECT TO authenticated
    USING ((SELECT auth.uid()) = user_id);

CREATE POLICY "Users can create own proposals"
    ON public.travel_assistant_proposals FOR INSERT TO authenticated
    WITH CHECK (
        (SELECT auth.uid()) = user_id
        AND EXISTS (
            SELECT 1 FROM public.travel_assistant_conversations c
            WHERE c.id = conversation_id AND c.user_id = (SELECT auth.uid())
        )
    );

CREATE POLICY "Users can update own proposals"
    ON public.travel_assistant_proposals FOR UPDATE TO authenticated
    USING ((SELECT auth.uid()) = user_id)
    WITH CHECK ((SELECT auth.uid()) = user_id);
