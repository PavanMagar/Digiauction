import { useEffect, useState, useCallback } from "react";
import { useParams, Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { User, Timer, Gavel, Trophy, Radio, Users, MapPin, Calendar, TrendingUp } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import type { Tournament, AuctionState, Profile, Team, TournamentPlayer } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import PublicLayout from "@/components/layout/PublicLayout";

export default function AuctionSpectator() {
  const { code } = useParams<{ code: string }>();
  const [tournament, setTournament] = useState<Tournament | null>(null);
  const [auctionState, setAuctionState] = useState<AuctionState | null>(null);
  const [currentPlayerProfile, setCurrentPlayerProfile] = useState<Profile | null>(null);
  const [currentTournamentPlayer, setCurrentTournamentPlayer] = useState<TournamentPlayer | null>(null);
  const [teams, setTeams] = useState<Team[]>([]);
  const [timeLeft, setTimeLeft] = useState(45);
  const [bids, setBids] = useState<any[]>([]);
  const [soldPlayers, setSoldPlayers] = useState<(TournamentPlayer & { player_profile?: Profile })[]>([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    if (!code) return;
    (async () => {
      const { data } = await supabase.from("tournaments").select("*").eq("unique_code", code.toUpperCase()).single();
      if (!data) { setNotFound(true); setLoading(false); return; }
      setTournament(data);
      setLoading(false);
    })();
  }, [code]);

  const fetchState = useCallback(async () => {
    if (!tournament) return;
    const [stateRes, teamsRes, soldRes] = await Promise.all([
      supabase.from("auction_state").select("*").eq("tournament_id", tournament.id).single(),
      supabase.from("teams").select("*").eq("tournament_id", tournament.id).eq("status", "approved"),
      supabase.from("tournament_players").select("*").eq("tournament_id", tournament.id).eq("auction_status", "sold"),
    ]);
    setAuctionState(stateRes.data);
    setTeams(teamsRes.data || []);

    if (soldRes.data && soldRes.data.length > 0) {
      const playerIds = soldRes.data.map(p => p.player_id);
      const { data: profiles } = await supabase.from("profiles").select("*").in("user_id", playerIds);
      setSoldPlayers(soldRes.data.map(p => ({ ...p, player_profile: profiles?.find(pr => pr.user_id === p.player_id) })));
    }

    if (stateRes.data?.current_player_id) {
      const [profileRes, tpRes, bidsRes] = await Promise.all([
        supabase.from("profiles").select("*").eq("user_id", stateRes.data.current_player_id).single(),
        supabase.from("tournament_players").select("*").eq("tournament_id", tournament.id).eq("player_id", stateRes.data.current_player_id).single(),
        supabase.from("auction_bids").select("*").eq("tournament_id", tournament.id).eq("player_id", stateRes.data.current_player_id).order("bid_amount", { ascending: false }),
      ]);
      setCurrentPlayerProfile(profileRes.data);
      setCurrentTournamentPlayer(tpRes.data);
      setBids(bidsRes.data || []);
    } else {
      setCurrentPlayerProfile(null); setCurrentTournamentPlayer(null); setBids([]);
    }
  }, [tournament]);

  useEffect(() => {
    if (!tournament) return;
    fetchState();
    const channel = supabase
      .channel(`spectator-${tournament.id}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "auction_state", filter: `tournament_id=eq.${tournament.id}` }, () => fetchState())
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "auction_bids", filter: `tournament_id=eq.${tournament.id}` }, () => fetchState())
      .on("postgres_changes", { event: "*", schema: "public", table: "tournament_players", filter: `tournament_id=eq.${tournament.id}` }, () => fetchState())
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [tournament, fetchState]);

  useEffect(() => {
    if (!auctionState?.is_active || !auctionState?.timer_started_at) return;
    const interval = setInterval(() => {
      const elapsed = (Date.now() - new Date(auctionState.timer_started_at!).getTime()) / 1000;
      setTimeLeft(Math.ceil(Math.max(0, auctionState.timer_duration - elapsed)));
    }, 200);
    return () => clearInterval(interval);
  }, [auctionState]);

  const highestBidTeam = teams.find(t => t.id === auctionState?.highest_bidder_team_id);
  const isComplete = tournament?.status === "auction_complete" || tournament?.status === "completed";
  const isLive = auctionState?.is_active;
  const timerPercent = auctionState ? (timeLeft / auctionState.timer_duration) * 100 : 100;

  if (loading) return (
    <PublicLayout>
      <div className="flex items-center justify-center py-32">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    </PublicLayout>
  );

  if (notFound) return (
    <PublicLayout>
      <div className="flex items-center justify-center py-32">
        <div className="text-center">
          <div className="mx-auto mb-5 flex h-20 w-20 items-center justify-center rounded-2xl bg-muted">
            <Gavel className="h-10 w-10 text-muted-foreground" />
          </div>
          <h1 className="font-heading text-2xl font-bold text-foreground">Auction Not Found</h1>
          <p className="text-muted-foreground mt-2 max-w-sm mx-auto">Invalid tournament code or the auction hasn't started yet.</p>
          <Button asChild variant="outline" className="mt-6">
            <Link to="/">Go Home</Link>
          </Button>
        </div>
      </div>
    </PublicLayout>
  );

  return (
    <PublicLayout>
      <div className="container mx-auto px-3 sm:px-6 py-4 sm:py-8 space-y-4 sm:space-y-8">

        {/* Tournament Banner + Status */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
          <div className="rounded-2xl border border-border bg-card overflow-hidden">
            <div className="p-4 sm:p-8">
              <div className="flex flex-col gap-4">
                <div>
                  <div className="flex items-center gap-2 sm:gap-3 mb-2">
                    {isLive && (
                      <div className="flex items-center gap-1.5 rounded-full bg-destructive/10 px-2.5 py-1">
                        <div className="h-2 w-2 rounded-full bg-destructive animate-pulse" />
                        <span className="text-[10px] sm:text-xs font-bold text-destructive uppercase tracking-wider">Live</span>
                      </div>
                    )}
                    {isComplete && <Badge variant="secondary" className="text-[10px] sm:text-xs">Auction Complete</Badge>}
                    {!isLive && !isComplete && <Badge variant="outline" className="text-[10px] sm:text-xs">Waiting to Start</Badge>}
                  </div>
                  <h1 className="font-heading text-lg sm:text-3xl font-bold text-foreground">{tournament?.name}</h1>
                  <div className="mt-1.5 sm:mt-2 flex flex-wrap items-center gap-2 sm:gap-4 text-xs sm:text-sm text-muted-foreground">
                    <span className="flex items-center gap-1"><Trophy className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-primary" />{tournament?.sports_type}</span>
                    {tournament?.location && <span className="flex items-center gap-1"><MapPin className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-primary" />{tournament?.location}</span>}
                    <span className="flex items-center gap-1"><Calendar className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-primary" />{tournament?.start_date}</span>
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-2 sm:gap-4">
                  <div className="rounded-lg sm:rounded-xl bg-muted/50 px-3 py-2 sm:px-4 sm:py-3 text-center">
                    <div className="font-heading text-base sm:text-lg font-bold text-foreground">{teams.length}</div>
                    <div className="text-[9px] sm:text-[10px] text-muted-foreground uppercase tracking-wider">Teams</div>
                  </div>
                  <div className="rounded-lg sm:rounded-xl bg-muted/50 px-3 py-2 sm:px-4 sm:py-3 text-center">
                    <div className="font-heading text-base sm:text-lg font-bold text-foreground">{soldPlayers.length}</div>
                    <div className="text-[9px] sm:text-[10px] text-muted-foreground uppercase tracking-wider">Sold</div>
                  </div>
                  <div className="rounded-lg sm:rounded-xl bg-muted/50 px-3 py-2 sm:px-4 sm:py-3 text-center">
                    <div className="font-heading text-base sm:text-lg font-bold text-foreground">
                      ₹{((tournament?.team_purse || 0) / 100000).toFixed(0)}L
                    </div>
                    <div className="text-[9px] sm:text-[10px] text-muted-foreground uppercase tracking-wider">Purse</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Waiting state */}
        {!isLive && !isComplete && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
            className="rounded-2xl border border-border bg-card p-12 sm:p-20 text-center"
          >
            <div className="mx-auto mb-5 flex h-20 w-20 items-center justify-center rounded-2xl bg-primary/10">
              <Radio className="h-10 w-10 text-primary" />
            </div>
            <h2 className="font-heading text-2xl font-bold text-foreground">Auction Not Live Yet</h2>
            <p className="text-muted-foreground mt-2 max-w-md mx-auto">Stay on this page — it will update automatically when the auction begins.</p>
            <div className="mt-6 flex justify-center">
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <div className="h-1.5 w-1.5 rounded-full bg-primary animate-pulse" />
                Listening for updates...
              </div>
            </div>
          </motion.div>
        )}

        {/* Live Auction */}
        {isLive && (
          <AnimatePresence mode="wait">
            {auctionState?.current_player_id && currentPlayerProfile ? (
              <motion.div key="bidding" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} className="space-y-4 sm:space-y-6">

                {/* Timer Progress Bar - Full Width */}
                <div className="rounded-full h-1.5 sm:h-2 bg-muted overflow-hidden">
                  <motion.div
                    className={`h-full rounded-full ${timeLeft <= 10 ? "bg-destructive" : "bg-primary"}`}
                    style={{ width: `${timerPercent}%` }}
                    transition={{ duration: 0.2 }}
                  />
                </div>

                {/* Main Bidding Grid */}
                <div className="grid gap-4 sm:gap-6 grid-cols-1 lg:grid-cols-3">

                  {/* Player Card */}
                  <div className="rounded-xl sm:rounded-2xl border border-border bg-card p-4 sm:p-6">
                    <div className="text-[9px] sm:text-[10px] font-semibold text-muted-foreground uppercase tracking-widest mb-3 sm:mb-5">Now Bidding</div>
                    <div className="flex items-center gap-4 sm:flex-col sm:items-center sm:text-center">
                      <div className="flex h-14 w-14 sm:h-20 sm:w-20 items-center justify-center rounded-xl sm:rounded-2xl gradient-primary shrink-0 sm:mb-4">
                        <User className="h-7 w-7 sm:h-10 sm:w-10 text-primary-foreground" />
                      </div>
                      <div>
                        <div className="font-heading text-base sm:text-xl font-bold text-foreground">{currentPlayerProfile.full_name}</div>
                        <div className="text-xs sm:text-sm text-muted-foreground mt-0.5 sm:mt-1">{currentPlayerProfile.sports?.join(", ")}</div>
                      </div>
                    </div>
                    <div className="mt-3 sm:mt-5 grid grid-cols-3 gap-2 sm:gap-3">
                      {[
                        { label: "Age", value: currentPlayerProfile.age || "—" },
                        { label: "Skill", value: currentTournamentPlayer?.skill || "—" },
                        { label: "Base", value: `₹${((currentTournamentPlayer?.base_price || 100000) / 1000).toFixed(0)}K` },
                      ].map(s => (
                        <div key={s.label} className="rounded-lg sm:rounded-xl bg-muted/50 p-2 sm:p-3 text-center">
                          <div className="text-[9px] sm:text-[10px] text-muted-foreground uppercase">{s.label}</div>
                          <div className="font-heading font-bold text-foreground mt-0.5 text-xs sm:text-sm">{s.value}</div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Center: Price + Timer */}
                  <div className="rounded-xl sm:rounded-2xl border border-border bg-card p-4 sm:p-6 flex flex-col items-center justify-center">
                    <div className="text-[9px] sm:text-[10px] font-semibold text-muted-foreground uppercase tracking-widest mb-2 sm:mb-3">Current Price</div>
                    <div className="font-heading text-3xl sm:text-5xl lg:text-6xl font-bold gradient-text">
                      ₹{(auctionState.highest_bid || 0).toLocaleString()}
                    </div>
                    <div className="text-xs sm:text-sm text-muted-foreground mt-1 sm:mt-2">
                      {highestBidTeam ? (
                        <span className="flex items-center gap-1.5"><TrendingUp className="h-3 w-3 sm:h-3.5 sm:w-3.5 text-primary" /> {highestBidTeam.name}</span>
                      ) : "No bids yet"}
                    </div>
                    <div className="mt-4 sm:mt-8 flex items-center gap-3 sm:gap-4 rounded-xl sm:rounded-2xl bg-muted/50 px-5 sm:px-8 py-3 sm:py-5">
                      <Timer className={`h-5 w-5 sm:h-7 sm:w-7 ${timeLeft <= 10 ? "text-destructive" : "text-primary"}`} />
                      <span className={`font-heading text-4xl sm:text-6xl font-bold tabular-nums ${timeLeft <= 10 ? "text-destructive animate-pulse" : "text-foreground"}`}>
                        {timeLeft}
                      </span>
                      <span className="text-xs sm:text-sm text-muted-foreground font-medium">sec</span>
                    </div>
                  </div>

                  {/* Bid History */}
                  <div className="rounded-xl sm:rounded-2xl border border-border bg-card p-4 sm:p-6">
                    <div className="text-[9px] sm:text-[10px] font-semibold text-muted-foreground uppercase tracking-widest mb-3 sm:mb-5">Bid History</div>
                    {bids.length === 0 ? (
                      <p className="text-sm text-muted-foreground text-center py-10">Waiting for first bid...</p>
                    ) : (
                      <div className="max-h-48 sm:max-h-80 overflow-y-auto space-y-1.5 sm:space-y-2 pr-1">
                        {bids.map((bid, i) => {
                          const bidTeam = teams.find(t => t.id === bid.team_id);
                          return (
                            <motion.div
                              key={bid.id}
                              initial={i === 0 ? { opacity: 0, x: 10 } : false}
                              animate={{ opacity: 1, x: 0 }}
                              className={`flex items-center justify-between text-xs sm:text-sm py-2 sm:py-2.5 px-2.5 sm:px-3.5 rounded-lg sm:rounded-xl ${
                                i === 0 ? "bg-primary/10 border border-primary/20" : "bg-muted/40"
                              }`}
                            >
                              <div className="flex items-center gap-2 min-w-0">
                                {i === 0 && <div className="h-2 w-2 rounded-full bg-primary shrink-0" />}
                                <span className="text-foreground truncate font-medium">{bidTeam?.name}</span>
                              </div>
                              <span className="font-heading font-bold text-foreground shrink-0 ml-2 sm:ml-3 text-xs sm:text-sm">₹{bid.bid_amount.toLocaleString()}</span>
                            </motion.div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              </motion.div>
            ) : (
              <motion.div key="waiting-player" initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                className="rounded-2xl border border-border bg-card p-12 text-center"
              >
                <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10">
                  <Gavel className="h-8 w-8 text-primary" />
                </div>
                <p className="font-heading text-lg font-semibold text-foreground">Next Player Coming Up</p>
                <p className="text-sm text-muted-foreground mt-1">The organizer is selecting the next player for bidding...</p>
              </motion.div>
            )}
          </AnimatePresence>
        )}

        {/* Team Purses */}
        {teams.length > 0 && (
          <div>
            <div className="flex items-center gap-2 mb-4">
              <Users className="h-4 w-4 text-primary" />
              <h3 className="font-heading text-sm font-semibold text-muted-foreground uppercase tracking-wider">Team Purses</h3>
            </div>
            <div className="grid gap-2 sm:gap-3 grid-cols-2 lg:grid-cols-4">
              {teams.map(t => (
                <div key={t.id} className="rounded-lg sm:rounded-xl border border-border bg-card p-3 sm:p-4 flex items-center justify-between">
                  <span className="font-medium text-foreground text-xs sm:text-sm truncate">{t.name}</span>
                  <span className="font-heading font-bold text-xs sm:text-sm text-foreground shrink-0 ml-2">₹{((t.remaining_purse || 0) / 100000).toFixed(1)}L</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Sold Players */}
        {soldPlayers.length > 0 && (
          <div>
            <div className="flex items-center gap-2 mb-4">
              <Trophy className="h-4 w-4 text-primary" />
              <h3 className="font-heading text-sm font-semibold text-muted-foreground uppercase tracking-wider">
                Sold Players ({soldPlayers.length})
              </h3>
            </div>
            <div className="grid gap-2 sm:gap-3 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
              {soldPlayers.map(p => {
                const t = teams.find(t => t.id === p.sold_to_team_id);
                return (
                  <div key={p.id} className="rounded-lg sm:rounded-xl border border-border bg-card p-3 sm:p-4 flex items-center gap-3 sm:gap-4">
                    <div className="flex h-9 w-9 sm:h-11 sm:w-11 items-center justify-center rounded-lg sm:rounded-xl bg-primary/10 shrink-0">
                      <User className="h-4 w-4 sm:h-5 sm:w-5 text-primary" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="font-heading font-semibold text-foreground text-xs sm:text-sm truncate">{p.player_profile?.full_name}</div>
                      <div className="text-[10px] sm:text-xs text-muted-foreground truncate">{p.player_profile?.sports?.join(", ")}</div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="font-heading font-bold text-foreground text-xs sm:text-sm">₹{(p.sold_price || 0).toLocaleString()}</div>
                      <div className="text-[9px] sm:text-[10px] text-muted-foreground">→ {t?.name}</div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Complete with no sold */}
        {isComplete && soldPlayers.length === 0 && (
          <div className="rounded-2xl border border-border bg-card p-12 text-center">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-muted">
              <Gavel className="h-8 w-8 text-muted-foreground" />
            </div>
            <p className="font-heading text-lg font-bold text-foreground">Auction Complete</p>
            <p className="text-sm text-muted-foreground mt-1">No players were sold in this auction.</p>
          </div>
        )}
      </div>
    </PublicLayout>
  );
}
