REVOKE ALL ON FUNCTION public.can_view_tournament_data(uuid) FROM anon;
REVOKE ALL ON FUNCTION public.is_tournament_organizer(uuid) FROM anon;
REVOKE ALL ON FUNCTION public.can_view_tournament_profile(uuid) FROM anon;