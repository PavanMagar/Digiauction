import { useEffect, useState, useCallback } from "react";
import { User, Timer, Gavel, Eye, Trophy, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import type { Tournament, AuctionState, Profile, Team, TournamentPlayer } from "@/hooks/useAuth";

interface PlayerAuctionPanelProps {
  tournament: Tournament;
}

function PlayerPopup({ player, onClose }: { player: TournamentPlayer & { player_profile?: Profile }; onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/40 p-4" onClick={onClose}>
      <div className="w-full max-w-sm rounded-xl border border-border bg-card p-6 shadow-lg" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-heading text-lg font-bold text-foreground">Player Details</h3>
          <button onClick={onClose} className="p-2 rounded-lg hover:bg-muted text-muted-foreground"><X className="h-5 w-5" /></button>
        </div>
        <div className="flex items-center gap-4 mb-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-lg gradient-primary">
            <User className="h-7 w-7 text-primary-foreground" />
          </div>
          <div>
            <div className="font-heading text-xl font-bold text-foreground">{player.player_profile?.full_name}</div>
            <div className="text-sm text-muted-foreground">{player.player_profile?.sports?.join(", ")}</div>
          </div>
        </div>
        <div className="space-y-2 text-sm">
          <div className="flex justify-between py-2 border-b border-border"><span className="text-muted-foreground">Age</span><span className="font-medium text-foreground">{player.player_profile?.age || "—"}</span></div>
          <div className="flex justify-between py-2 border-b border-border"><span className="text-muted-foreground">Skill</span><span className="font-medium text-foreground">{player.skill || "—"}</span></div>
          <div className="flex justify-between py-2"><span className="text-muted-foreground">Base Price</span><span className="font-medium text-foreground">₹{(player.base_price || 100000).toLocaleString()}</span></div>
        </div>
      </div>
    </div>
  );
}

export default function PlayerAuctionPanel({ tournament }: PlayerAuctionPanelProps) {
  const [auctionState, setAuctionState] = useState<AuctionState | null>(null);
  const [currentPlayerProfile, setCurrentPlayerProfile] = useState<Profile | null>(null);
  const [currentTournamentPlayer, setCurrentTournamentPlayer] = useState<TournamentPlayer | null>(null);
  const [teams, setTeams] = useState<Team[]>([]);
  const [timeLeft, setTimeLeft] = useState(45);
  const [bids, setBids] = useState<any[]>([]);
  const [soldPlayers, setSoldPlayers] = useState<(TournamentPlayer & { player_profile?: Profile })[]>([]);
  const [myRegistration, setMyRegistration] = useState<TournamentPlayer | null>(null);
  const [selectedPlayer, setSelectedPlayer] = useState<(TournamentPlayer & { player_profile?: Profile }) | null>(null);

  const fetchState = useCallback(async () => {
    const { data: { user } } = await supabase.auth.getUser();
    const [stateRes, teamsRes, soldRes] = await Promise.all([
      supabase.from("auction_state").select("*").eq("tournament_id", tournament.id).single(),
      supabase.from("teams").select("*").eq("tournament_id", tournament.id).eq("status", "approved"),
      supabase.from("tournament_players").select("*").eq("tournament_id", tournament.id).eq("auction_status", "sold"),
    ]);
    setAuctionState(stateRes.data);
    setTeams(teamsRes.data || []);

    if (user) {
      const { data: reg } = await supabase.from("tournament_players").select("*").eq("tournament_id", tournament.id).eq("player_id", user.id).single();
      setMyRegistration(reg);
    }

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
  }, [tournament.id]);

  useEffect(() => {
    fetchState();
    const channel = supabase
      .channel(`player-auction-${tournament.id}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "auction_state", filter: `tournament_id=eq.${tournament.id}` }, () => fetchState())
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "auction_bids", filter: `tournament_id=eq.${tournament.id}` }, () => fetchState())
      .on("postgres_changes", { event: "*", schema: "public", table: "tournament_players", filter: `tournament_id=eq.${tournament.id}` }, () => fetchState())
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [tournament.id, fetchState]);

  useEffect(() => {
    if (!auctionState?.is_active || !auctionState?.timer_started_at) return;
    const interval = setInterval(() => {
      const elapsed = (Date.now() - new Date(auctionState.timer_started_at!).getTime()) / 1000;
      setTimeLeft(Math.ceil(Math.max(0, auctionState.timer_duration - elapsed)));
    }, 200);
    return () => clearInterval(interval);
  }, [auctionState]);

  const isComplete = tournament.status === "auction_complete" || tournament.status === "completed";
  const highestBidTeam = teams.find(t => t.id === auctionState?.highest_bidder_team_id);
  const myTeam = myRegistration?.sold_to_team_id ? teams.find(t => t.id === myRegistration.sold_to_team_id) : null;

  if (isComplete) {
    return (
      <div className="space-y-6">
        <div className="rounded-xl border border-border bg-card p-6 text-center">
          <Gavel className="mx-auto h-10 w-10 text-muted-foreground mb-3" />
          <p className="font-heading text-lg font-bold text-foreground">Auction Complete</p>
        </div>

        {myRegistration && (
          <div className={`rounded-xl border-2 bg-card p-6 ${myRegistration.auction_status === "sold" ? "border-primary/30" : "border-muted"}`}>
            <h3 className="font-heading text-lg font-bold text-foreground mb-2">Your Auction Result</h3>
            {myRegistration.auction_status === "sold" ? (
              <div>
                <Badge className="mb-2">SOLD ✅</Badge>
                <p className="text-foreground">Purchased by <strong>{myTeam?.name}</strong> for <strong>₹{(myRegistration.sold_price || 0).toLocaleString()}</strong></p>
              </div>
            ) : (
              <div>
                <Badge variant="secondary">UNSOLD</Badge>
                <p className="text-sm text-muted-foreground mt-1">You were not purchased in this auction.</p>
              </div>
            )}
          </div>
        )}

        {soldPlayers.length > 0 && (
          <div>
            <h3 className="font-heading text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3 flex items-center gap-2">
              <Trophy className="h-4 w-4 text-primary" /> Auction Results
            </h3>
            <div className="space-y-2">
              {soldPlayers.map(p => {
                const t = teams.find(t => t.id === p.sold_to_team_id);
                return (
                  <button key={p.id} onClick={() => setSelectedPlayer(p)}
                    className="w-full flex items-center justify-between rounded-lg border border-border bg-card p-3 hover:shadow-sm transition-shadow text-left">
                    <div>
                      <div className="font-medium text-foreground">{p.player_profile?.full_name}</div>
                      <div className="text-xs text-muted-foreground">{p.player_profile?.sports?.join(", ")}</div>
                    </div>
                    <div className="text-right">
                      <div className="font-heading font-bold text-foreground">₹{(p.sold_price || 0).toLocaleString()}</div>
                      <div className="text-xs text-muted-foreground">→ {t?.name}</div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}
        {selectedPlayer && <PlayerPopup player={selectedPlayer} onClose={() => setSelectedPlayer(null)} />}
      </div>
    );
  }

  if (!auctionState?.is_active) {
    return (
      <div className="rounded-xl border-2 border-dashed border-border py-12 text-center">
        <Eye className="mx-auto h-10 w-10 text-muted-foreground mb-3" />
        <p className="text-muted-foreground">Auction is not live. Check back when the organizer starts it.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2 rounded-lg bg-destructive/10 px-4 py-2.5">
        <div className="h-2.5 w-2.5 rounded-full bg-destructive animate-pulse" />
        <span className="text-sm font-semibold text-destructive">AUCTION LIVE — Spectator View</span>
      </div>

      {auctionState.current_player_id && currentPlayerProfile ? (
        <div className="grid gap-3 sm:gap-4 grid-cols-1 lg:grid-cols-[240px_1fr_240px]">
          {/* LEFT: Player */}
          <div className="rounded-xl border border-border bg-card p-4 sm:p-5">
            <h4 className="text-[9px] sm:text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 sm:mb-3">Player on Bid</h4>
            <div className="flex flex-col items-center text-center">
              <button onClick={() => currentTournamentPlayer && setSelectedPlayer({ ...currentTournamentPlayer, player_profile: currentPlayerProfile } as any)}
                className="flex h-14 w-14 items-center justify-center rounded-lg gradient-primary mb-3 hover:opacity-90 transition-opacity">
                <User className="h-7 w-7 text-primary-foreground" />
              </button>
              <div className="font-heading text-lg font-bold text-foreground">{currentPlayerProfile.full_name}</div>
              <div className="text-sm text-muted-foreground">{currentPlayerProfile.sports?.join(", ")}</div>
              <div className="text-xs text-muted-foreground mt-1">Base: ₹{(currentTournamentPlayer?.base_price || 100000).toLocaleString()}</div>
            </div>
          </div>

          {/* CENTER: Price + Timer */}
          <div className="rounded-xl border border-border bg-card p-4 sm:p-6 flex flex-col items-center justify-center">
            <div className="text-[9px] sm:text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Current Price</div>
            <div className="font-heading text-3xl sm:text-4xl font-bold gradient-text">₹{(auctionState.highest_bid || 0).toLocaleString()}</div>
            <div className="text-xs sm:text-sm text-muted-foreground mt-1">{highestBidTeam?.name || "No bids yet"}</div>
            <div className="mt-3 sm:mt-5 flex items-center gap-2 sm:gap-3">
              <Timer className="h-5 w-5 sm:h-6 sm:w-6 text-destructive" />
              <span className={`font-heading text-3xl sm:text-5xl font-bold ${timeLeft <= 10 ? "text-destructive animate-pulse" : "text-foreground"}`}>{timeLeft}s</span>
            </div>
          </div>

          {/* RIGHT: Bid Feed */}
          <div className="rounded-xl border border-border bg-card p-4 sm:p-5">
            <h4 className="text-[9px] sm:text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 sm:mb-3">Live Bids</h4>
            {bids.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-4">No bids yet</p>
            ) : (
              <div className="max-h-48 overflow-y-auto space-y-1.5">
                {bids.map((bid, i) => {
                  const bidTeam = teams.find(t => t.id === bid.team_id);
                  return (
                    <div key={bid.id} className={`flex items-center justify-between text-sm py-2 px-3 rounded-lg ${i === 0 ? "bg-primary/10 border border-primary/20" : "bg-muted/50"}`}>
                      <span className="text-foreground truncate">{bidTeam?.name}</span>
                      <span className="font-heading font-bold text-foreground shrink-0 ml-2">₹{bid.bid_amount.toLocaleString()}</span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="rounded-xl border-2 border-dashed border-border py-8 text-center">
          <Gavel className="mx-auto h-8 w-8 text-muted-foreground mb-2" />
          <p className="text-muted-foreground">Waiting for the next player to be put on bid...</p>
        </div>
      )}

      {soldPlayers.length > 0 && (
        <div>
          <h3 className="font-heading text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-2">Sold So Far ({soldPlayers.length})</h3>
          <div className="space-y-1">
            {soldPlayers.map(p => {
              const t = teams.find(t => t.id === p.sold_to_team_id);
              return (
                <button key={p.id} onClick={() => setSelectedPlayer(p)}
                  className="w-full flex items-center justify-between text-sm py-2 px-3 rounded-lg border border-border bg-card hover:shadow-sm text-left">
                  <span className="text-foreground">{p.player_profile?.full_name}</span>
                  <span className="text-muted-foreground">₹{(p.sold_price || 0).toLocaleString()} → {t?.name}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}
      {selectedPlayer && <PlayerPopup player={selectedPlayer} onClose={() => setSelectedPlayer(null)} />}
    </div>
  );
}
