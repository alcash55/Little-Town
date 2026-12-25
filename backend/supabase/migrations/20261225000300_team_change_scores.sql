-- When a player changes team during a bingo, what they earned so far stays with
-- the old team. Each row here holds the scores of all of the player's accounts
-- at the moment they left a team. Scoring credits the gains up to that point to
-- that team, and only later gains to the next one.
--
-- A trigger writes the row in the same write as the team change, so every path
-- is covered: one assignment, a whole draft, a reset, a new captain, and a
-- deleted team.
--
-- Changes made before this migration were never recorded, so running bingos
-- keep today's totals and split only from the next change on.
--
-- Apply before the backend rollout. Safe to run again.

CREATE TABLE IF NOT EXISTS public.bingo_player_team_changes (
  id         bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  bingo_id   uuid NOT NULL REFERENCES public.bingos(id) ON DELETE CASCADE,
  player_id  uuid NOT NULL REFERENCES public.bingo_players(id) ON DELETE CASCADE,
  -- The team the player left. NULL once that team is deleted: its gains then
  -- belong to nobody, and must not move on to the player's next team.
  team_id    uuid REFERENCES public.bingo_teams(id) ON DELETE SET NULL,
  -- [{ side_account_id (null for the main account), skills, activities }]
  scores     jsonb NOT NULL,
  changed_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS bingo_player_team_changes_bingo_idx
  ON public.bingo_player_team_changes (bingo_id);
CREATE INDEX IF NOT EXISTS bingo_player_team_changes_player_idx
  ON public.bingo_player_team_changes (player_id);
CREATE INDEX IF NOT EXISTS bingo_player_team_changes_team_idx
  ON public.bingo_player_team_changes (team_id);

ALTER TABLE public.bingo_player_team_changes ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS bingo_player_team_changes_deny_all ON public.bingo_player_team_changes;
CREATE POLICY bingo_player_team_changes_deny_all ON public.bingo_player_team_changes
  FOR ALL TO anon, authenticated USING (false);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.bingo_player_team_changes TO service_role;

CREATE OR REPLACE FUNCTION public.record_team_change()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public, pg_temp
AS $$
BEGIN
  -- Moves before the start have nothing to split. Finished bingos are included
  -- so a late move cannot carry a result to another team.
  IF NOT EXISTS (
    SELECT 1 FROM public.bingos b
    WHERE b.id = NEW.bingo_id AND b.status <> 'draft'
  ) THEN
    RETURN NULL;
  END IF;

  INSERT INTO public.bingo_player_team_changes (bingo_id, player_id, team_id, scores)
  VALUES (
    NEW.bingo_id,
    NEW.id,
    -- Looked up because this also runs while the team itself is being deleted.
    (SELECT t.id FROM public.bingo_teams t WHERE t.id = OLD.team_id),
    COALESCE(
      (
        SELECT jsonb_agg(jsonb_build_object(
          'side_account_id', h.side_account_id,
          'skills', h.skills,
          'activities', h.activities
        ))
        FROM public.bingo_player_hiscores h
        WHERE h.player_id = NEW.id AND h.type = 'current'
      ),
      '[]'::jsonb
    )
  );
  RETURN NULL;
END;
$$;

REVOKE ALL ON FUNCTION public.record_team_change() FROM PUBLIC, anon, authenticated;

-- Joining from no team needs no row: gains made without a team count for the
-- team the player joins next.
CREATE OR REPLACE TRIGGER trg_record_team_change
  AFTER UPDATE OF team_id ON public.bingo_players
  FOR EACH ROW
  WHEN (OLD.team_id IS NOT NULL AND OLD.team_id IS DISTINCT FROM NEW.team_id)
  EXECUTE FUNCTION public.record_team_change();

NOTIFY pgrst, 'reload schema';
