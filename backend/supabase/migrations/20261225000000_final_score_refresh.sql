-- Scores refresh one last time when a bingo ends. The request, the attempt
-- count and the result live on the bingo row, so a server restart neither
-- loses the refresh nor repeats it.
--
-- Apply before the backend rollout. Safe to run again. Bingos that are already
-- finished keep final_refresh_requested_at NULL and are never refreshed.

ALTER TABLE public.bingos
  ADD COLUMN IF NOT EXISTS final_refresh_requested_at timestamptz,
  ADD COLUMN IF NOT EXISTS final_refresh_attempts smallint NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS final_refresh_next_at timestamptz,
  ADD COLUMN IF NOT EXISTS final_refresh_finished_at timestamptz,
  -- RuneScape names that kept their last score because no attempt succeeded.
  ADD COLUMN IF NOT EXISTS final_refresh_missing text[] NOT NULL DEFAULT '{}';

-- ---------------------------------------------------------------------------
-- A trigger, because a bingo can end three ways (the cron, "End early", and a
-- status edit) and the request has to commit together with the status.
--
-- The request time comes from updated_at when the write sets it. The backend
-- compares it with fetch times from its own clock, so using the database clock
-- here could make a fresh fetch look too old.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.request_final_score_refresh()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
BEGIN
  IF NEW.status IN ('draft', 'active') THEN
    NEW.final_refresh_requested_at := NULL;
  ELSIF OLD.status = 'active' THEN
    NEW.final_refresh_requested_at := CASE
      WHEN NEW.updated_at IS DISTINCT FROM OLD.updated_at THEN NEW.updated_at
      ELSE now()
    END;
  ELSE
    RETURN NEW;
  END IF;
  NEW.final_refresh_attempts := 0;
  NEW.final_refresh_next_at := NEW.final_refresh_requested_at;
  NEW.final_refresh_finished_at := NULL;
  NEW.final_refresh_missing := '{}';
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.request_final_score_refresh()
  FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE TRIGGER bingos_request_final_score_refresh
  BEFORE UPDATE OF status ON public.bingos
  FOR EACH ROW
  WHEN (OLD.status IS DISTINCT FROM NEW.status)
  EXECUTE FUNCTION public.request_final_score_refresh();

-- ---------------------------------------------------------------------------
-- Same function as before, with two refusals:
--   1. Older hiscores never replace newer ones.
--   2. Nothing is saved once the bingo's scores are final. A refresh or a team
--      move that began before the end can still be waiting for the hiscores
--      then, and would add play from after the event.
-- Both return the stored row, or NULL when the account has none.
--
-- FOR SHARE makes a save and the closing of the result take turns.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.upsert_player_hiscore_current(
  p_player_id uuid,
  p_side_account_id uuid,
  p_skills jsonb,
  p_activities jsonb,
  p_taken_at timestamptz
)
RETURNS public.bingo_player_hiscores
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
DECLARE
  v_row bingo_player_hiscores;
  v_final_at timestamptz;
BEGIN
  SELECT b.final_refresh_finished_at INTO v_final_at
  FROM bingos b
  WHERE b.id = (SELECT p.bingo_id FROM bingo_players p WHERE p.id = p_player_id)
  FOR SHARE;

  IF v_final_at IS NOT NULL THEN
    NULL;
  ELSIF p_side_account_id IS NULL THEN
    INSERT INTO bingo_player_hiscores AS h (player_id, side_account_id, type, skills, activities, taken_at)
    VALUES (p_player_id, NULL, 'current', p_skills, p_activities, p_taken_at)
    ON CONFLICT (player_id, type) WHERE side_account_id IS NULL
    DO UPDATE SET skills = EXCLUDED.skills, activities = EXCLUDED.activities, taken_at = EXCLUDED.taken_at
      WHERE h.taken_at <= EXCLUDED.taken_at
    RETURNING * INTO v_row;
  ELSE
    INSERT INTO bingo_player_hiscores AS h (player_id, side_account_id, type, skills, activities, taken_at)
    VALUES (p_player_id, p_side_account_id, 'current', p_skills, p_activities, p_taken_at)
    ON CONFLICT (side_account_id, type) WHERE side_account_id IS NOT NULL
    DO UPDATE SET skills = EXCLUDED.skills, activities = EXCLUDED.activities, taken_at = EXCLUDED.taken_at
      WHERE h.taken_at <= EXCLUDED.taken_at
    RETURNING * INTO v_row;
  END IF;

  -- Nothing was written. Return the row that stands.
  IF v_row.id IS NULL THEN
    SELECT * INTO v_row FROM bingo_player_hiscores
    WHERE type = 'current'
      AND player_id = p_player_id
      AND side_account_id IS NOT DISTINCT FROM p_side_account_id;
  END IF;

  RETURN v_row;
END;
$$;
REVOKE ALL ON FUNCTION public.upsert_player_hiscore_current(uuid, uuid, jsonb, jsonb, timestamptz)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.upsert_player_hiscore_current(uuid, uuid, jsonb, jsonb, timestamptz)
  TO service_role;

NOTIFY pgrst, 'reload schema';
