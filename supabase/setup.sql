-- ============================================================
-- SportBid - Complete Database Setup Script
-- ============================================================
-- Run this SQL in the Supabase SQL Editor (Dashboard > SQL Editor)
-- This creates all tables, enums, functions, triggers, and RLS policies
-- ============================================================

-- ============================================================
-- 1. ENUMS
-- ============================================================

CREATE TYPE public.app_role AS ENUM ('organizer', 'team_owner', 'player');

CREATE TYPE public.participation_status AS ENUM ('pending', 'approved', 'rejected');

CREATE TYPE public.player_auction_status AS ENUM ('unsold', 'sold');

CREATE TYPE public.tournament_status AS ENUM (
  'draft',
  'registration',
  'auction_live',
  'auction_complete',
  'completed'
);

-- ============================================================
-- 2. TABLES
-- ============================================================

-- User Roles Table (separate from profiles for security)
CREATE TABLE public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role app_role NOT NULL,
  UNIQUE (user_id, role)
);

-- Profiles Table
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  email TEXT,
  role app_role NOT NULL,
  org_name TEXT,
  avatar_url TEXT,
  player_code TEXT DEFAULT upper(substr(md5(random()::text), 1, 8)),
  sports TEXT[],
  age INTEGER,
  experience TEXT,
  skill TEXT,
  base_price BIGINT DEFAULT 100000,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Tournaments Table
CREATE TABLE public.tournaments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organizer_id UUID NOT NULL,
  name TEXT NOT NULL,
  sports_type TEXT NOT NULL,
  location TEXT,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  auction_date DATE,
  auction_time TIME,
  team_limit INTEGER NOT NULL DEFAULT 8,
  team_purse BIGINT NOT NULL DEFAULT 10000000,
  squad_limit INTEGER NOT NULL DEFAULT 15,
  player_limit INTEGER NOT NULL DEFAULT 100,
  player_min_age INTEGER DEFAULT 16,
  player_max_age INTEGER DEFAULT 45,
  required_player_fields JSONB DEFAULT '["name", "age", "skill", "experience", "base_price"]'::jsonb,
  status tournament_status NOT NULL DEFAULT 'draft',
  unique_code TEXT NOT NULL DEFAULT upper(substr(md5(random()::text), 1, 8)),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Teams Table
CREATE TABLE public.teams (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id UUID NOT NULL,
  tournament_id UUID NOT NULL REFERENCES public.tournaments(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  sports_type TEXT NOT NULL,
  status participation_status NOT NULL DEFAULT 'pending',
  remaining_purse BIGINT,
  unique_code TEXT NOT NULL DEFAULT upper(substr(md5(random()::text), 1, 8)),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Tournament Players Table
CREATE TABLE public.tournament_players (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tournament_id UUID NOT NULL REFERENCES public.tournaments(id) ON DELETE CASCADE,
  player_id UUID NOT NULL,
  base_price BIGINT DEFAULT 100000,
  skill TEXT,
  status participation_status NOT NULL DEFAULT 'pending',
  auction_status player_auction_status DEFAULT 'unsold',
  sold_price BIGINT,
  sold_to_team_id UUID REFERENCES public.teams(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Auction State Table (one per tournament)
CREATE TABLE public.auction_state (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tournament_id UUID NOT NULL REFERENCES public.tournaments(id) ON DELETE CASCADE,
  is_active BOOLEAN NOT NULL DEFAULT false,
  current_player_id UUID,
  highest_bid BIGINT DEFAULT 0,
  highest_bidder_team_id UUID REFERENCES public.teams(id) ON DELETE SET NULL,
  timer_duration INTEGER NOT NULL DEFAULT 45,
  timer_started_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (tournament_id)
);

-- Auction Bids Table
CREATE TABLE public.auction_bids (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tournament_id UUID NOT NULL REFERENCES public.tournaments(id) ON DELETE CASCADE,
  player_id UUID NOT NULL,
  team_id UUID NOT NULL REFERENCES public.teams(id) ON DELETE CASCADE,
  bid_amount BIGINT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============================================================
-- 3. DATABASE FUNCTIONS
-- ============================================================

-- Function to check user role (used in RLS policies)
CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role app_role)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = 'public'
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = _user_id AND role = _role
  )
$$;

-- Function to get profile ID from user ID
CREATE OR REPLACE FUNCTION public.get_profile_id(_user_id UUID)
RETURNS UUID
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = 'public'
AS $$
  SELECT id FROM public.profiles WHERE user_id = _user_id LIMIT 1
$$;

-- Auto-update updated_at timestamp
CREATE OR REPLACE FUNCTION public.update_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = 'public'
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- Handle new user signup (auto-create profile + user_role)
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $$
BEGIN
  INSERT INTO public.profiles (user_id, role, full_name, email, org_name, sports, age, experience, skill, base_price)
  VALUES (
    NEW.id,
    (NEW.raw_user_meta_data->>'role')::app_role,
    COALESCE(NEW.raw_user_meta_data->>'full_name', ''),
    NEW.email,
    NEW.raw_user_meta_data->>'org_name',
    CASE WHEN NEW.raw_user_meta_data->>'sports' IS NOT NULL 
      THEN string_to_array(NEW.raw_user_meta_data->>'sports', ',')
      ELSE NULL END,
    (NEW.raw_user_meta_data->>'age')::integer,
    NEW.raw_user_meta_data->>'experience',
    NEW.raw_user_meta_data->>'skill',
    COALESCE((NEW.raw_user_meta_data->>'base_price')::bigint, 100000)
  );
  
  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, (NEW.raw_user_meta_data->>'role')::app_role);
  
  RETURN NEW;
END;
$$;

-- Delete user account (cascading cleanup)
CREATE OR REPLACE FUNCTION public.delete_user_account()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $$
DECLARE
  _user_id uuid := auth.uid();
  _role app_role;
BEGIN
  SELECT role INTO _role FROM public.user_roles WHERE user_id = _user_id LIMIT 1;
  
  IF _role = 'organizer' THEN
    DELETE FROM public.auction_bids WHERE tournament_id IN (SELECT id FROM public.tournaments WHERE organizer_id = _user_id);
    DELETE FROM public.auction_state WHERE tournament_id IN (SELECT id FROM public.tournaments WHERE organizer_id = _user_id);
    DELETE FROM public.tournament_players WHERE tournament_id IN (SELECT id FROM public.tournaments WHERE organizer_id = _user_id);
    DELETE FROM public.teams WHERE tournament_id IN (SELECT id FROM public.tournaments WHERE organizer_id = _user_id);
    DELETE FROM public.tournaments WHERE organizer_id = _user_id;
  ELSIF _role = 'team_owner' THEN
    DELETE FROM public.auction_bids WHERE team_id IN (SELECT id FROM public.teams WHERE owner_id = _user_id);
    UPDATE public.auction_state SET highest_bidder_team_id = NULL, highest_bid = 0 
      WHERE highest_bidder_team_id IN (SELECT id FROM public.teams WHERE owner_id = _user_id);
    UPDATE public.tournament_players SET sold_to_team_id = NULL, sold_price = NULL, auction_status = 'unsold'
      WHERE sold_to_team_id IN (SELECT id FROM public.teams WHERE owner_id = _user_id);
    DELETE FROM public.teams WHERE owner_id = _user_id;
  ELSIF _role = 'player' THEN
    DELETE FROM public.tournament_players WHERE player_id = _user_id;
  END IF;
  
  DELETE FROM public.user_roles WHERE user_id = _user_id;
  DELETE FROM public.profiles WHERE user_id = _user_id;
  DELETE FROM auth.users WHERE id = _user_id;
END;
$$;

-- ============================================================
-- 4. TRIGGERS
-- ============================================================

-- Auto-create profile on user signup
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- Auto-update timestamps
CREATE TRIGGER update_profiles_updated_at BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

CREATE TRIGGER update_tournaments_updated_at BEFORE UPDATE ON public.tournaments
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

CREATE TRIGGER update_teams_updated_at BEFORE UPDATE ON public.teams
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

CREATE TRIGGER update_auction_state_updated_at BEFORE UPDATE ON public.auction_state
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

-- ============================================================
-- 5. ENABLE ROW LEVEL SECURITY
-- ============================================================

ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tournaments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.teams ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tournament_players ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.auction_state ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.auction_bids ENABLE ROW LEVEL SECURITY;

-- ============================================================
-- 6. RLS POLICIES
-- ============================================================

-- === user_roles ===
CREATE POLICY "Users can read own roles" ON public.user_roles
  FOR SELECT TO authenticated USING (auth.uid() = user_id);

-- === profiles ===
CREATE POLICY "Anyone can read profiles" ON public.profiles
  FOR SELECT USING (true);

CREATE POLICY "Users can insert own profile" ON public.profiles
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own profile" ON public.profiles
  FOR UPDATE USING (auth.uid() = user_id);

-- === tournaments ===
CREATE POLICY "Anyone can read tournaments" ON public.tournaments
  FOR SELECT USING (true);

CREATE POLICY "Organizers can create tournaments" ON public.tournaments
  FOR INSERT WITH CHECK (
    auth.uid() = organizer_id AND has_role(auth.uid(), 'organizer')
  );

CREATE POLICY "Organizers can update own tournaments" ON public.tournaments
  FOR UPDATE USING (
    auth.uid() = organizer_id AND has_role(auth.uid(), 'organizer')
  );

CREATE POLICY "Organizers can delete own tournaments" ON public.tournaments
  FOR DELETE USING (
    auth.uid() = organizer_id AND has_role(auth.uid(), 'organizer')
  );

-- === teams ===
CREATE POLICY "Anyone can read teams" ON public.teams
  FOR SELECT USING (true);

CREATE POLICY "Team owners can create teams" ON public.teams
  FOR INSERT WITH CHECK (
    auth.uid() = owner_id AND has_role(auth.uid(), 'team_owner')
  );

CREATE POLICY "Team owners can update own teams" ON public.teams
  FOR UPDATE USING (
    auth.uid() = owner_id AND has_role(auth.uid(), 'team_owner')
  );

CREATE POLICY "Organizers can update teams in their tournaments" ON public.teams
  FOR UPDATE USING (
    EXISTS (SELECT 1 FROM tournaments t WHERE t.id = teams.tournament_id AND t.organizer_id = auth.uid())
  );

CREATE POLICY "Team owners can delete own teams" ON public.teams
  FOR DELETE USING (
    auth.uid() = owner_id AND has_role(auth.uid(), 'team_owner')
  );

-- === tournament_players ===
CREATE POLICY "Anyone can read tournament players" ON public.tournament_players
  FOR SELECT USING (true);

CREATE POLICY "Players can join tournaments" ON public.tournament_players
  FOR INSERT WITH CHECK (
    auth.uid() = player_id AND has_role(auth.uid(), 'player')
  );

CREATE POLICY "Organizers can update tournament players" ON public.tournament_players
  FOR UPDATE USING (
    EXISTS (SELECT 1 FROM tournaments t WHERE t.id = tournament_players.tournament_id AND t.organizer_id = auth.uid())
  );

CREATE POLICY "Players can update own registrations" ON public.tournament_players
  FOR UPDATE USING (
    auth.uid() = player_id AND has_role(auth.uid(), 'player')
  );

CREATE POLICY "Organizers can delete tournament players" ON public.tournament_players
  FOR DELETE USING (
    EXISTS (SELECT 1 FROM tournaments t WHERE t.id = tournament_players.tournament_id AND t.organizer_id = auth.uid())
  );

CREATE POLICY "Players can delete own registrations" ON public.tournament_players
  FOR DELETE USING (
    auth.uid() = player_id AND has_role(auth.uid(), 'player')
  );

-- === auction_state ===
CREATE POLICY "Anyone can read auction state" ON public.auction_state
  FOR SELECT USING (true);

CREATE POLICY "Organizers can manage auction state" ON public.auction_state
  FOR INSERT WITH CHECK (
    EXISTS (SELECT 1 FROM tournaments t WHERE t.id = auction_state.tournament_id AND t.organizer_id = auth.uid())
  );

CREATE POLICY "Organizers can update auction state" ON public.auction_state
  FOR UPDATE USING (
    EXISTS (SELECT 1 FROM tournaments t WHERE t.id = auction_state.tournament_id AND t.organizer_id = auth.uid())
  );

CREATE POLICY "Team owners can update auction state on bid" ON public.auction_state
  FOR UPDATE USING (
    EXISTS (SELECT 1 FROM teams t WHERE t.tournament_id = auction_state.tournament_id AND t.owner_id = auth.uid() AND t.status = 'approved')
  );

CREATE POLICY "Organizers can delete auction state" ON public.auction_state
  FOR DELETE USING (
    EXISTS (SELECT 1 FROM tournaments t WHERE t.id = auction_state.tournament_id AND t.organizer_id = auth.uid())
  );

-- === auction_bids ===
CREATE POLICY "Anyone can read auction bids" ON public.auction_bids
  FOR SELECT USING (true);

CREATE POLICY "Team owners can place bids" ON public.auction_bids
  FOR INSERT WITH CHECK (
    has_role(auth.uid(), 'team_owner') AND
    EXISTS (SELECT 1 FROM teams t WHERE t.id = auction_bids.team_id AND t.owner_id = auth.uid())
  );

CREATE POLICY "Organizers can delete auction bids in their tournaments" ON public.auction_bids
  FOR DELETE USING (
    EXISTS (SELECT 1 FROM tournaments t WHERE t.id = auction_bids.tournament_id AND t.organizer_id = auth.uid())
  );

CREATE POLICY "Team owners can delete own bids" ON public.auction_bids
  FOR DELETE USING (
    EXISTS (SELECT 1 FROM teams t WHERE t.id = auction_bids.team_id AND t.owner_id = auth.uid())
  );

-- ============================================================
-- 7. ENABLE REALTIME
-- ============================================================

ALTER PUBLICATION supabase_realtime ADD TABLE public.auction_state;
ALTER PUBLICATION supabase_realtime ADD TABLE public.auction_bids;
ALTER PUBLICATION supabase_realtime ADD TABLE public.tournament_players;
ALTER PUBLICATION supabase_realtime ADD TABLE public.teams;

-- ============================================================
-- SETUP COMPLETE!
-- ============================================================
