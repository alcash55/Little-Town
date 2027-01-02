-- One RuneScape account belongs to at most one player in a bingo, as a main or
-- as a side account, in any capitalization or spacing. 20261225000200 covers a
-- main against a side account. This adds two side accounts of different players,
-- two spellings of one main, and two users claiming spellings of one name.
--
-- The rule is per bingo because every bingo registers its players again.
--
-- These are triggers and not unique indexes: an index cannot be built over
-- duplicates that are already stored. Those rows are left alone and keep
-- working. backend/README.md, "Side account links", has the queries that list
-- them.
--
-- Apply after 20261225000200 and before the backend rollout. Safe to run again.

CREATE OR REPLACE FUNCTION public.check_side_account_is_not_a_main()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_bingo_id uuid;
  v_holder text;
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

  SELECT p.rsn::text INTO v_holder
  FROM public.bingo_players p
  WHERE p.bingo_id = v_bingo_id
    AND p.id <> NEW.player_id
    AND public.account_name_key(p.rsn::text) = public.account_name_key(NEW.rsn)
  LIMIT 1;
  IF v_holder IS NOT NULL THEN
    RAISE EXCEPTION 'SIDE_ACCOUNT_IS_A_MAIN' USING DETAIL = v_holder;
  END IF;

  -- Leaves out the row itself, so an admin can move a link between players.
  SELECT p.rsn::text INTO v_holder
  FROM public.bingo_player_side_accounts s
  JOIN public.bingo_players p ON p.id = s.player_id
  WHERE p.bingo_id = v_bingo_id
    AND p.id <> NEW.player_id
    AND s.id <> NEW.id
    AND public.account_name_key(s.rsn) = public.account_name_key(NEW.rsn)
  LIMIT 1;
  IF v_holder IS NOT NULL THEN
    RAISE EXCEPTION 'SIDE_ACCOUNT_IS_LINKED' USING DETAIL = v_holder;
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
  v_holder text;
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

  SELECT p.rsn::text INTO v_holder
  FROM public.bingo_player_side_accounts s
  JOIN public.bingo_players p ON p.id = s.player_id
  WHERE p.bingo_id = NEW.bingo_id
    AND p.id <> NEW.id
    AND public.account_name_key(s.rsn) = public.account_name_key(NEW.rsn::text)
  LIMIT 1;
  IF v_holder IS NOT NULL THEN
    RAISE EXCEPTION 'MAIN_IS_A_SIDE_ACCOUNT' USING DETAIL = v_holder;
  END IF;

  -- An equal rsn is left to UNIQUE (bingo_id, rsn). Refusing it here would turn
  -- two identical registrations at once into an error instead of a no-op.
  SELECT p.rsn::text INTO v_holder
  FROM public.bingo_players p
  WHERE p.bingo_id = NEW.bingo_id
    AND p.id <> NEW.id
    AND p.rsn <> NEW.rsn
    AND public.account_name_key(p.rsn::text) = public.account_name_key(NEW.rsn::text)
  LIMIT 1;
  IF v_holder IS NOT NULL THEN
    RAISE EXCEPTION 'MAIN_IS_REGISTERED' USING DETAIL = v_holder;
  END IF;
  RETURN NEW;
END;
$$;

-- UNIQUE (rsn_normalized) tells "iron bob" from "iron-bob", so two users could
-- each claim the same account. Raised as a unique violation because the backend
-- already answers that with 409 RSN_TAKEN.
CREATE OR REPLACE FUNCTION public.check_rsn_claim_is_free()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF TG_OP = 'UPDATE' THEN
    IF public.account_name_key(NEW.rsn_normalized) = public.account_name_key(OLD.rsn_normalized) THEN
      RETURN NEW;
    END IF;
  ELSE
    -- A user's own row is locked before the shared lock, the order an UPDATE
    -- uses. The other way round, a claim and a rename could deadlock.
    PERFORM 1 FROM public.rsn_claims c WHERE c.user_id = NEW.user_id FOR UPDATE;
    IF EXISTS (
      SELECT 1 FROM public.rsn_claims c
      WHERE c.user_id = NEW.user_id
        AND public.account_name_key(c.rsn_normalized) = public.account_name_key(NEW.rsn_normalized)
    ) THEN
      RETURN NEW;
    END IF;
  END IF;

  PERFORM pg_advisory_xact_lock(hashtextextended('rsn-claims', 0));

  IF EXISTS (
    SELECT 1 FROM public.rsn_claims c
    WHERE c.user_id <> NEW.user_id
      AND public.account_name_key(c.rsn_normalized) = public.account_name_key(NEW.rsn_normalized)
  ) THEN
    RAISE EXCEPTION 'RSN_CLAIM_IS_TAKEN' USING ERRCODE = 'unique_violation';
  END IF;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE TRIGGER trg_rsn_claim_is_free
  BEFORE INSERT OR UPDATE OF rsn_normalized ON public.rsn_claims
  FOR EACH ROW EXECUTE FUNCTION public.check_rsn_claim_is_free();

REVOKE ALL ON FUNCTION public.check_side_account_is_not_a_main() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.check_main_is_not_a_side_account() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.check_rsn_claim_is_free() FROM PUBLIC, anon, authenticated;

NOTIFY pgrst, 'reload schema';
