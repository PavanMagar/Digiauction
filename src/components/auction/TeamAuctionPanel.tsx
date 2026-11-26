import { useEffect, useState, useCallback } from "react";
import { User, Timer, Gavel, TrendingUp, Users, Trophy, Wallet, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import type { Tournament, Team, AuctionState, Profile, TournamentPlayer } from "@/hooks/useAuth";

interface TeamAuctionPanelProps {
  tournament: Tournament;
  team: Team;
  onRefresh: () => void;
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
          <div className="flex justify-between py-2 border-b border-border"><span className="text-muted-foreground">Experience</span><span className="font-medium text-foreground">{player.player_profile?.experience || "—"}</span></div>
          <div className="flex justify-between py-2"><span className="text-muted-foreground">Base Price</span><span className="font-medium text-foreground">₹{(player.base_price || 100000).toLocaleString()}</span></div>
        </div>
      </div>
    </div>
  );
}

export default function TeamAuctionPanel({ tournament, team, onRefresh }: TeamAuctionPanelProps) {
  const [auctionState, setAuctionState] = useState<AuctionState | null>(null);
  const [currentPlayerProfile, setCurrentPlayerProfile] = useState<Profile | null>(null);
  const [currentTournamentPlayer, setCurrentTournamentPlayer] = useState<TournamentPlayer | null>(null);
  const [bidAmount, setBidAmount] = useState("");
  const [timeLeft, setTimeLeft] = useState(45);
  const [bidding, setBidding] = useState(false);
  const [teams, setTeams] = useState<Team[]>([]);
  const [squad, setSquad] = useState<(TournamentPlayer & { player_profile?: Profile })[]>([]);
  const [bids, setBids] = useState<any[]>([]);
  const [selectedPlayer, setSelectedPlayer] = useState<(TournamentPlayer & { player_profile?: Profile }) | null>(null);

  const fetchState = useCallback(async () => {
    const [stateRes, teamsRes, squadRes] = await Promise.all([
      supabase.from("auction_state").select("*").eq("tournament_id", tournament.id).single(),
      supabase.from("teams").select("*").eq("tournament_id", tournament.id).eq("status", "approved"),
      supabase.from("tournament_players").select("*").eq("tournament_id", tournament.id).eq("sold_to_team_id", team.id),
    ]);
    setAuctionState(stateRes.data);
    setTeams(teamsRes.data || []);

    if (squadRes.data && squadRes.data.length > 0) {
      const playerIds = squadRes.data.map(p => p.player_id);
      const { data: profiles } = await supabase.from("profiles").select("*").in("user_id", playerIds);
      setSquad(squadRes.data.map(p => ({ ...p, player_profile: profiles?.find(pr => pr.user_id === p.player_id) })));
    } else { setSquad([]); }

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
  }, [tournament.id, team.id]);

  useEffect(() => {
    fetchState();
    const channel = supabase
      .channel(`team-auction-${tournament.id}-${team.id}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "auction_state", filter: `tournament_id=eq.${tournament.id}` }, () => { fetchState(); onRefresh(); })
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "auction_bids", filter: `tournament_id=eq.${tournament.id}` }, () => fetchState())
      .on("postgres_changes", { event: "*", schema: "public", table: "tournament_players", filter: `tournament_id=eq.${tournament.id}` }, () => { fetchState(); onRefresh(); })
      .on("postgres_changes", { event: "*", schema: "public", table: "teams", filter: `tournament_id=eq.${tournament.id}` }, () => { fetchState(); onRefresh(); })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [tournament.id, team.id, fetchState, onRefresh]);

  useEffect(() => {
    if (!auctionState?.is_active || !auctionState?.timer_started_at) return;
    const interval = setInterval(() => {
      const elapsed = (Date.now() - new Date(auctionState.timer_started_at!).getTime()) / 1000;
      setTimeLeft(Math.ceil(Math.max(0, auctionState.timer_duration - elapsed)));
    }, 200);
    return () => clearInterval(interval);
  }, [auctionState]);

  const placeBid = async () => {
    const amount = parseInt(bidAmount);
    if (!amount || amount <= (auctionState?.highest_bid || 0)) { toast.error("Bid must be higher than current bid"); return; }
    if (amount > (team.remaining_purse || 0)) { toast.error("Insufficient purse!"); return; }
    setBidding(true);
    try {
      const { error: bidError } = await supabase.from("auction_bids").insert({
        tournament_id: tournament.id, player_id: auctionState!.current_player_id!, team_id: team.id, bid_amount: amount,
      });
      if (bidError) throw bidError;
      await supabase.from("auction_state").update({
        highest_bid: amount, highest_bidder_team_id: team.id, timer_started_at: new Date().toISOString(),
      }).eq("tournament_id", tournament.id);
      toast.success(`Bid placed: ₹${amount.toLocaleString()}`);
      setBidAmount("");
    } catch (err: any) { toast.error(err.message); } finally { setBidding(false); }
  };

  const isAuctionComplete = tournament.status === "auction_complete" || tournament.status === "completed";

  if (isAuctionComplete) {
    return (
      <div className="space-y-6">
        <div className="rounded-xl border border-border bg-card p-6 text-center">
          <Gavel className="mx-auto h-10 w-10 text-muted-foreground mb-3" />
          <p className="font-heading text-lg font-bold text-foreground">Auction Complete</p>
        </div>
        <TeamSquadView squad={squad} team={team} tournament={tournament} onPlayerClick={setSelectedPlayer} />
        {selectedPlayer && <PlayerPopup player={selectedPlayer} onClose={() => setSelectedPlayer(null)} />}
      </div>
    );
  }

  if (!auctionState?.is_active) {
    return (
      <div className="space-y-6">
        <div className="rounded-xl border-2 border-dashed border-border py-12 text-center">
          <Gavel className="mx-auto h-10 w-10 text-muted-foreground mb-3" />
          <p className="text-muted-foreground">Auction is not live yet. Wait for the organizer to start it.</p>
        </div>
        {squad.length > 0 && <TeamSquadView squad={squad} team={team} tournament={tournament} onPlayerClick={setSelectedPlayer} />}
        {selectedPlayer && <PlayerPopup player={selectedPlayer} onClose={() => setSelectedPlayer(null)} />}
      </div>
    );
  }

  const highestBidTeam = teams.find(t => t.id === auctionState.highest_bidder_team_id);
  const isMyBid = auctionState.highest_bidder_team_id === team.id;
  const basePrice = currentTournamentPlayer?.base_price || 100000;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2 rounded-lg bg-destructive/10 px-4 py-2.5">
        <div className="h-2.5 w-2.5 rounded-full bg-destructive animate-pulse" />
        <span className="text-sm font-semibold text-destructive">AUCTION LIVE</span>
      </div>

      {/* Purse */}
      <div className="flex items-center justify-between rounded-xl border border-border bg-card p-4">
        <div className="flex items-center gap-2">
          <Wallet className="h-5 w-5 text-primary" />
          <span className="text-sm text-muted-foreground">Remaining Purse</span>
        </div>
        <span className="font-heading text-xl font-bold text-foreground">₹{(team.remaining_purse || 0).toLocaleString()}</span>
      </div>

      {auctionState.current_player_id && currentPlayerProfile ? (
        <>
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
                <div className="text-xs text-muted-foreground mt-1">
                  {currentTournamentPlayer?.skill || "—"} • Base: ₹{basePrice.toLocaleString()}
                </div>
              </div>
            </div>

            {/* CENTER: Price + Timer */}
            <div className="rounded-xl border border-border bg-card p-4 sm:p-6 flex flex-col items-center justify-center">
              <div className="text-[9px] sm:text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Current Price</div>
              <div className="font-heading text-3xl sm:text-4xl font-bold gradient-text">₹{(auctionState.highest_bid || 0).toLocaleString()}</div>
              <div className="text-sm text-muted-foreground mt-1">
                {isMyBid ? "🏆 Your bid is highest!" : highestBidTeam ? `Leading: ${highestBidTeam.name}` : "No bids yet"}
              </div>
              <div className="mt-3 sm:mt-5 flex items-center gap-2 sm:gap-3">
                <Timer className="h-5 w-5 sm:h-6 sm:w-6 text-destructive" />
                <span className={`font-heading text-3xl sm:text-5xl font-bold ${timeLeft <= 10 ? "text-destructive animate-pulse" : "text-foreground"}`}>
                  {timeLeft}s
                </span>
              </div>
            </div>

            {/* RIGHT: Bid Feed */}
            <div className="rounded-xl border border-border bg-card p-4 sm:p-5">
              <h4 className="text-[9px] sm:text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 sm:mb-3">Bid History</h4>
              {bids.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-4">No bids yet</p>
              ) : (
                <div className="max-h-48 overflow-y-auto space-y-1.5">
                  {bids.map((bid, i) => {
                    const bidTeam = teams.find(t => t.id === bid.team_id);
                    return (
                      <div key={bid.id} className={`flex items-center justify-between text-sm py-2 px-3 rounded-lg ${
                        bid.team_id === team.id ? "bg-primary/10 border border-primary/20" : i === 0 ? "bg-accent/10" : "bg-muted/50"
                      }`}>
                        <span className="text-foreground truncate">{bidTeam?.name} {bid.team_id === team.id && "👈"}</span>
                        <span className="font-heading font-bold text-foreground shrink-0 ml-2">₹{bid.bid_amount.toLocaleString()}</span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* BOTTOM: Bid Controls */}
          <div className="rounded-xl border border-border bg-card p-5">
            <div className="flex flex-col sm:flex-row gap-3 items-center">
              <Input type="number" value={bidAmount} onChange={e => setBidAmount(e.target.value)}
                placeholder={`Min ₹${((auctionState.highest_bid || 0) + 100000).toLocaleString()}`}
                className="flex-1" />
              <Button onClick={placeBid} disabled={bidding || timeLeft <= 0}
                className="gradient-primary border-0 text-primary-foreground gap-2 hover:opacity-90 h-11 px-8 w-full sm:w-auto">
                <TrendingUp className="h-5 w-5" /> {bidding ? "Bidding..." : "Place Bid"}
              </Button>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              {[100000, 500000, 1000000, 2000000].map(amount => {
                const bidVal = (auctionState.highest_bid || 0) + amount;
                return (
                  <Button key={amount} variant="outline" size="sm" onClick={() => setBidAmount(bidVal.toString())} className="text-xs">
                    +₹{(amount / 100000).toFixed(0)}L
                  </Button>
                );
              })}
            </div>
          </div>
        </>
      ) : (
        <div className="rounded-xl border-2 border-dashed border-border py-8 text-center">
          <Gavel className="mx-auto h-8 w-8 text-muted-foreground mb-2" />
          <p className="text-muted-foreground">Waiting for organizer to put a player on bid...</p>
        </div>
      )}

      {squad.length > 0 && <TeamSquadView squad={squad} team={team} tournament={tournament} onPlayerClick={setSelectedPlayer} />}
      {selectedPlayer && <PlayerPopup player={selectedPlayer} onClose={() => setSelectedPlayer(null)} />}
    </div>
  );
}

function TeamSquadView({ squad, team, tournament, onPlayerClick }: {
  squad: (TournamentPlayer & { player_profile?: Profile })[];
  team: Team; tournament: Tournament;
  onPlayerClick: (p: TournamentPlayer & { player_profile?: Profile }) => void;
}) {
  return (
    <div>
      <h3 className="font-heading text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3 flex items-center gap-2">
        <Trophy className="h-4 w-4 text-primary" /> My Squad ({squad.length}/{tournament.squad_limit})
      </h3>
      <div className="space-y-2">
        {squad.map(p => (
          <button key={p.id} onClick={() => onPlayerClick(p)}
            className="w-full flex items-center justify-between rounded-lg border border-border bg-card p-3 hover:shadow-sm transition-shadow text-left">
            <div>
              <div className="font-medium text-foreground">{p.player_profile?.full_name}</div>
              <div className="text-xs text-muted-foreground">{p.skill || p.player_profile?.sports?.join(", ")}</div>
            </div>
            <div className="font-heading font-bold text-foreground text-sm">₹{(p.sold_price || 0).toLocaleString()}</div>
          </button>
        ))}
      </div>
    </div>
  );
}
