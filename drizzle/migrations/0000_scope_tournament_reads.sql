CREATE OR REPLACE FUNCTION public.can_view_tournament_data(_tournament_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
  SELECT auth.uid() IS NOT NULL AND EXISTS (
    SELECT 1
    FROM public.tournaments t
    WHERE t.id = _tournament_id
      AND (
        t.organizer_id = auth.uid()
        OR EXISTS (
          SELECT 1
          FROM public.teams tm
          WHERE tm.tournament_id = t.id
            AND tm.owner_id = auth.uid()
        )
        OR EXISTS (
          SELECT 1
          FROM public.tournament_players tp
          WHERE tp.tournament_id = t.id
            AND tp.player_id = auth.uid()
        )
        OR t.status IN (
          'auction_live'::public.tournament_status,
          'auction_complete'::public.tournament_status,
          'completed'::public.tournament_status
        )
      )
  )
$function$;

CREATE OR REPLACE FUNCTION public.is_tournament_organizer(_tournament_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
  SELECT auth.uid() IS NOT NULL AND EXISTS (
    SELECT 1
    FROM public.tournaments t
    WHERE t.id = _tournament_id
      AND t.organizer_id = auth.uid()
  )
$function$;

CREATE OR REPLACE FUNCTION public.can_view_tournament_profile(_profile_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
  SELECT auth.uid() IS NOT NULL AND (
    _profile_user_id = auth.uid()
    OR EXISTS (
      SELECT 1
      FROM public.tournaments t
      WHERE public.can_view_tournament_data(t.id)
        AND (
          (
            EXISTS (
              SELECT 1
              FROM public.teams target_team
              WHERE target_team.tournament_id = t.id
                AND target_team.owner_id = _profile_user_id
                AND (
                  target_team.status = 'approved'::public.participation_status
                  OR public.is_tournament_organizer(t.id)
                )
            )
          )
          OR EXISTS (
            SELECT 1
            FROM public.tournament_players target_player
            WHERE target_player.tournament_id = t.id
              AND target_player.player_id = _profile_user_id
              AND (
                target_player.status = 'approved'::public.participation_status
                OR public.is_tournament_organizer(t.id)
              )
          )
        )
    )
  )
$function$;

REVOKE ALL ON FUNCTION public.can_view_tournament_data(uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.is_tournament_organizer(uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.can_view_tournament_profile(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.can_view_tournament_data(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_tournament_organizer(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.can_view_tournament_profile(uuid) TO authenticated;

DROP POLICY IF EXISTS "Anyone can read tournaments" ON public.tournaments;
CREATE POLICY "Relevant users can read tournaments"
ON public.tournaments
FOR SELECT
TO authenticated
USING (
  organizer_id = auth.uid()
  OR status = 'registration'::public.tournament_status
  OR public.can_view_tournament_data(id)
);

DROP POLICY IF EXISTS "Anyone can read teams" ON public.teams;
CREATE POLICY "Tournament participants can read teams"
ON public.teams
FOR SELECT
TO authenticated
USING (
  owner_id = auth.uid()
  OR public.is_tournament_organizer(tournament_id)
  OR (
    status = 'approved'::public.participation_status
    AND public.can_view_tournament_data(tournament_id)
  )
);

DROP POLICY IF EXISTS "Anyone can read tournament players" ON public.tournament_players;
CREATE POLICY "Tournament participants can read players"
ON public.tournament_players
FOR SELECT
TO authenticated
USING (
  player_id = auth.uid()
  OR public.is_tournament_organizer(tournament_id)
  OR (
    status = 'approved'::public.participation_status
    AND public.can_view_tournament_data(tournament_id)
  )
);

DROP POLICY IF EXISTS "Anyone can read auction bids" ON public.auction_bids;
CREATE POLICY "Tournament participants can read bids"
ON public.auction_bids
FOR SELECT
TO authenticated
USING (public.can_view_tournament_data(tournament_id));

DROP POLICY IF EXISTS "Anyone can read auction state" ON public.auction_state;
CREATE POLICY "Tournament participants can read auction state"
ON public.auction_state
FOR SELECT
TO authenticated
USING (public.can_view_tournament_data(tournament_id));

DROP POLICY IF EXISTS "Anyone can read profiles" ON public.profiles;
CREATE POLICY "Users can read relevant profiles"
ON public.profiles
FOR SELECT
TO authenticated
USING (public.can_view_tournament_profile(user_id));