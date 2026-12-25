-- Scoring reads bingo_players.team_id and the drafter board shows
-- captain_team_id. set_team_captain only wrote the second, so a captain could
-- show on one team while their points went to another.
--
-- Apply before the backend rollout. Safe to run again.

-- ---------------------------------------------------------------------------
-- set_team_captain: also puts the new captain on the team. Clearing a
-- captaincy, and replacing a captain, both leave team_id alone, so the player
-- stays on the team as a normal member.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.set_team_captain(
  p_bingo_id uuid,
  p_rsn text,
  p_captain_team_id uuid
)
RETURNS SETOF public.bingo_players
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM bingo_players WHERE bingo_id = p_bingo_id AND rsn = p_rsn
  ) THEN
    RAISE EXCEPTION 'Player "%" not found in this bingo', p_rsn;
  END IF;

  IF p_captain_team_id IS NOT NULL THEN
    IF NOT EXISTS (
      SELECT 1 FROM bingo_teams WHERE id = p_captain_team_id AND bingo_id = p_bingo_id
    ) THEN
      RAISE EXCEPTION 'Captain team not found for this bingo';
    END IF;

    -- Clear any existing captain of this team first so the
    -- uq_bingo_players_one_captain_per_team partial unique index is never
    -- violated mid-flight.
    UPDATE bingo_players
    SET captain_team_id = NULL
    WHERE bingo_id = p_bingo_id
      AND captain_team_id = p_captain_team_id;
  END IF;

  RETURN QUERY
  UPDATE bingo_players
  SET captain_team_id = p_captain_team_id,
      team_id = COALESCE(p_captain_team_id, team_id)
  WHERE bingo_id = p_bingo_id
    AND rsn = p_rsn
  RETURNING *;
END;
$$;
REVOKE ALL ON FUNCTION public.set_team_captain(uuid, text, uuid)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.set_team_captain(uuid, text, uuid) TO service_role;

-- ---------------------------------------------------------------------------
-- Refuse any other write that puts a captain on a different team. A trigger
-- and not a CHECK, because finished bingos may hold old mismatched rows that
-- the repair below leaves alone, and a CHECK would block unrelated updates to
-- them, such as an RSN rename.
--
-- NULL on either side passes. Deleting a team clears team_id and
-- captain_team_id through two separate ON DELETE SET NULL updates, so one is
-- briefly NULL while the other is not.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.check_captain_on_team()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
BEGIN
  IF NEW.captain_team_id <> NEW.team_id THEN
    RAISE EXCEPTION 'Player "%" captains another team', NEW.rsn
      USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.check_captain_on_team()
  FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE TRIGGER bingo_players_captain_on_team
  BEFORE INSERT OR UPDATE OF team_id, captain_team_id ON public.bingo_players
  FOR EACH ROW EXECUTE FUNCTION public.check_captain_on_team();

-- ---------------------------------------------------------------------------
-- Repair existing rows. The captain's team wins because that is what the board
-- shows. Only draft and active bingos: changing team_id in a finished one
-- would move points in a result people have already seen.
-- ---------------------------------------------------------------------------
UPDATE public.bingo_players AS p
SET team_id = p.captain_team_id
FROM public.bingos AS b
WHERE b.id = p.bingo_id
  AND b.status IN ('draft', 'active')
  AND p.captain_team_id IS NOT NULL
  AND p.team_id IS DISTINCT FROM p.captain_team_id;

NOTIFY pgrst, 'reload schema';
