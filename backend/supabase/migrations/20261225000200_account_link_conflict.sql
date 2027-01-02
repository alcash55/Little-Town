-- One account may not be a player's main and another player's side account in
-- the same bingo: its gains would count for both of them.
--
-- The check lives in triggers so every writer goes through it: an admin adding
-- a side account, registration, onboarding, and confirmed renames. Two requests
-- at the same moment take turns on a lock per bingo.
--
-- Links that already break the rule are left alone and keep working. The count
-- query is in backend/README.md, "Side account links".
--
-- Apply before the backend rollout. Safe to run again.

-- The hiscores treat spaces, underscores and hyphens in a name as the same
-- character. Same folding as sideAccountKey in src/db/players.ts.
CREATE OR REPLACE FUNCTION public.account_name_key(p_rsn text)
RETURNS text
LANGUAGE sql
IMMUTABLE
SET search_path = public, pg_temp
AS $$
  SELECT lower(btrim(regexp_replace(p_rsn, '[-_\s\u00A0]+', ' ', 'g')))
$$;

CREATE OR REPLACE FUNCTION public.check_side_account_is_not_a_main()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_bingo_id uuid;
  v_main text;
BEGIN
  IF TG_OP = 'UPDATE' THEN
    -- A new spelling of the same name links nothing new.
    IF NEW.player_id = OLD.player_id
       AND public.account_name_key(NEW.rsn) = public.account_name_key(OLD.rsn) THEN
      RETURN NEW;
    END IF;
  ELSIF EXISTS (
    SELECT 1 FROM public.bingo_player_side_accounts s
    WHERE s.player_id = NEW.player_id AND s.rsn = NEW.rsn
  ) THEN
    -- Adding the same link again stays a no-op through ON CONFLICT.
    RETURN NEW;
  END IF;

  -- The player row is locked before the bingo lock, the order a rename of a
  -- main account uses. The other way round, the two could deadlock.
  SELECT p.bingo_id INTO v_bingo_id
  FROM public.bingo_players p
  WHERE p.id = NEW.player_id
  FOR KEY SHARE;

  PERFORM pg_advisory_xact_lock(
    hashtextextended('account-links:' || v_bingo_id::text, 0)
  );

  SELECT p.rsn::text INTO v_main
  FROM public.bingo_players p
  WHERE p.bingo_id = v_bingo_id
    AND p.id <> NEW.player_id
    AND public.account_name_key(p.rsn::text) = public.account_name_key(NEW.rsn)
  LIMIT 1;

  IF v_main IS NOT NULL THEN
    RAISE EXCEPTION 'SIDE_ACCOUNT_IS_A_MAIN' USING DETAIL = v_main;
  END IF;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.check_main_is_not_a_side_account()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_owner text;
BEGIN
  IF TG_OP = 'UPDATE' THEN
    IF NEW.bingo_id = OLD.bingo_id
       AND public.account_name_key(NEW.rsn::text) = public.account_name_key(OLD.rsn::text) THEN
      RETURN NEW;
    END IF;
  ELSIF EXISTS (
    SELECT 1 FROM public.bingo_players p
    WHERE p.bingo_id = NEW.bingo_id AND p.rsn = NEW.rsn
  ) THEN
    RETURN NEW;
  END IF;

  PERFORM pg_advisory_xact_lock(
    hashtextextended('account-links:' || NEW.bingo_id::text, 0)
  );

  SELECT p.rsn::text INTO v_owner
  FROM public.bingo_player_side_accounts s
  JOIN public.bingo_players p ON p.id = s.player_id
  WHERE p.bingo_id = NEW.bingo_id
    AND p.id <> NEW.id
    AND public.account_name_key(s.rsn) = public.account_name_key(NEW.rsn::text)
  LIMIT 1;

  IF v_owner IS NOT NULL THEN
    RAISE EXCEPTION 'MAIN_IS_A_SIDE_ACCOUNT' USING DETAIL = v_owner;
  END IF;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE TRIGGER trg_side_account_is_not_a_main
  BEFORE INSERT OR UPDATE OF rsn, player_id ON public.bingo_player_side_accounts
  FOR EACH ROW EXECUTE FUNCTION public.check_side_account_is_not_a_main();

CREATE OR REPLACE TRIGGER trg_main_is_not_a_side_account
  BEFORE INSERT OR UPDATE OF rsn, bingo_id ON public.bingo_players
  FOR EACH ROW EXECUTE FUNCTION public.check_main_is_not_a_side_account();

REVOKE ALL ON FUNCTION public.account_name_key(text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.account_name_key(text) TO service_role;
REVOKE ALL ON FUNCTION public.check_side_account_is_not_a_main() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.check_main_is_not_a_side_account() FROM PUBLIC, anon, authenticated;

NOTIFY pgrst, 'reload schema';
