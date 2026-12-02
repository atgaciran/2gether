-- ============================================================================
-- 2gether — Supabase Initial Schema & Security Setup (BYOS)
-- ============================================================================
-- Run this script once in your Supabase Dashboard -> SQL Editor.
-- IMPORTANT: Replace 'REPLACE_WITH_YOUR_ROOM_SECRET' below with a strong
-- random secret (32+ chars) matching VITE_ROOM_SECRET in your local `.env`.
-- NEVER commit your real secret to this file!
-- ============================================================================

-- 1. Messages table (encrypted payloads only, minimal metadata)
CREATE TABLE IF NOT EXISTS public.messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sender TEXT NOT NULL CHECK (sender IN ('partner_a', 'partner_b')),
  recipient TEXT NOT NULL CHECK (recipient IN ('partner_a', 'partner_b')),
  ciphertext TEXT NOT NULL,
  iv TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  seen_at TIMESTAMPTZ NULL
);

-- Ensure full row data is sent on DELETE events for Realtime sync
ALTER TABLE public.messages REPLICA IDENTITY FULL;

-- Enable Row Level Security (deny-by-default)
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;

-- Explicit least-privilege grants (since automatic table API exposure is OFF)
REVOKE ALL ON TABLE public.messages FROM PUBLIC;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.messages TO anon;

-- 2. Room secret validation helper
CREATE OR REPLACE FUNCTION public.is_valid_room()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
AS $$
  SELECT coalesce(
    current_setting('request.headers', true)::json->>'x-room-secret',
    ''
  ) = 'REPLACE_WITH_YOUR_ROOM_SECRET';
$$;

-- 3. RLS policies (only requests carrying the matching x-room-secret header pass)
DROP POLICY IF EXISTS "room_select" ON public.messages;
CREATE POLICY "room_select" ON public.messages
  FOR SELECT TO anon USING (public.is_valid_room());

DROP POLICY IF EXISTS "room_insert" ON public.messages;
CREATE POLICY "room_insert" ON public.messages
  FOR INSERT TO anon WITH CHECK (public.is_valid_room());

DROP POLICY IF EXISTS "room_update" ON public.messages;
CREATE POLICY "room_update" ON public.messages
  FOR UPDATE TO anon
  USING (public.is_valid_room())
  WITH CHECK (public.is_valid_room());

DROP POLICY IF EXISTS "room_delete" ON public.messages;
CREATE POLICY "room_delete" ON public.messages
  FOR DELETE TO anon USING (public.is_valid_room());

-- 4. Lightweight keep-alive RPC for GitHub Actions (prevents 7-day free-tier pause)
CREATE OR REPLACE FUNCTION public.keepalive_ping()
RETURNS JSONB
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT jsonb_build_object(
    'status', 'ok',
    'timestamp', now()
  );
$$;

REVOKE ALL ON FUNCTION public.keepalive_ping() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.keepalive_ping() TO anon;

-- 5. Enable Realtime for public.messages
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime'
      AND schemaname = 'public'
      AND tablename = 'messages'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.messages;
  END IF;
END
$$;
