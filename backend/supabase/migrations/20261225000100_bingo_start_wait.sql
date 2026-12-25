-- A bingo waits to start until every account has a starting score. This column
-- keeps the accounts the last attempt could not load, so admins can see why.
-- Each entry is {"rsn": text, "found": boolean}.
--
-- Apply before the backend rollout. Safe to run again.

ALTER TABLE public.bingos
  ADD COLUMN IF NOT EXISTS start_waiting_for jsonb NOT NULL DEFAULT '[]'::jsonb;

NOTIFY pgrst, 'reload schema';
