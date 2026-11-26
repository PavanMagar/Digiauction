import { useEffect, useState, useCallback } from "react";
import { Radio, User, Timer, Gavel, StopCircle, SkipForward, Users, Trophy, TrendingUp, X, Eye, Copy, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import type { Tournament, Team, TournamentPlayer, Profile, AuctionState } from "@/hooks/useAuth";

interface AuctionControlPanelProps {
  tournament: Tournament;
  teams: (Team & { owner_profile?: Profile })[];
  players: (TournamentPlayer & { player_profile?: Profile })[];
  onRefresh: () => void;
}

function PlayerDetailPopup({ player, onClose }: { player: TournamentPlayer & { player_profile?: Profile }; onClose: () => void }) {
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
          <div className="flex justify-between py-2 border-b border-border"><span className="text-muted-foreground">Skill</span><span className="font-medium text-foreground">{player.skill || player.player_profile?.skill || "—"}</span></div>
          <div className="flex justify-between py-2 border-b border-border"><span className="text-muted-foreground">Experience</span><span className="font-medium text-foreground">{player.player_profile?.experience || "—"}</span></div>
          <div className="flex justify-between py-2 border-b border-border"><span className="text-muted-foreground">Base Price</span><span className="font-medium text-foreground">₹{(player.base_price || 100000).toLocaleString()}</span></div>
          <div className="flex justify-between py-2"><span className="text-muted-foreground">Auction Status</span>
            <Badge variant={player.auction_status === "sold" ? "default" : "secondary"}>{player.auction_status || "unsold"}</Badge>
          </div>
          {player.auction_status === "sold" && (
            <div className="flex justify-between py-2 border-t border-border"><span className="text-muted-foreground">Sold Price</span><span className="font-heading font-bold text-foreground">₹{(player.sold_price || 0).toLocaleString()}</span></div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function AuctionControlPanel({ tournament, teams, players, onRefresh }: AuctionControlPanelProps) {
  const [auctionState, setAuctionState] = useState<AuctionState | null>(null);
  const [bids, setBids] = useState<any[]>([]);
  const [timeLeft, setTimeLeft] = useState(45);
  const [selectedPlayer, setSelectedPlayer] = useState<(TournamentPlayer & { player_profile?: Profile }) | null>(null);
  const approvedPlayers = players.filter(p => p.status === "approved" && p.auction_status === "unsold");
  const soldPlayers = players.filter(p => p.status === "approved" && p.auction_status === "sold");
  const unsoldBidded = players.filter(p => p.status === "approved" && p.auction_status === "unsold");

  const fetchAuctionState = useCallback(async () => {
    const { data } = await supabase.from("auction_state").select("*").eq("tournament_id", tournament.id).single();
    setAuctionState(data);
    if (data?.current_player_id) {
      const { data: bidData } = await supabase.from("auction_bids").select("*").eq("tournament_id", tournament.id).eq("player_id", data.current_player_id).order("bid_amount", { ascending: false });
      setBids(bidData || []);
    } else {
      setBids([]);
    }
  }, [tournament.id]);

  useEffect(() => {
    fetchAuctionState();
    const channel = supabase
      .channel(`auction-ctrl-${tournament.id}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "auction_state", filter: `tournament_id=eq.${tournament.id}` }, () => { fetchAuctionState(); onRefresh(); })
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "auction_bids", filter: `tournament_id=eq.${tournament.id}` }, () => fetchAuctionState())
      .on("postgres_changes", { event: "*", schema: "public", table: "tournament_players", filter: `tournament_id=eq.${tournament.id}` }, () => { fetchAuctionState(); onRefresh(); })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [tournament.id, fetchAuctionState, onRefresh]);

  useEffect(() => {
    if (!auctionState?.is_active || !auctionState?.timer_started_at || !auctionState?.current_player_id) return;
    const interval = setInterval(() => {
      const elapsed = (Date.now() - new Date(auctionState.timer_started_at!).getTime()) / 1000;
      setTimeLeft(Math.ceil(Math.max(0, auctionState.timer_duration - elapsed)));
    }, 200);
    return () => clearInterval(interval);
  }, [auctionState]);

  const startAuction = async () => {
    const existing = await supabase.from("auction_state").select("id").eq("tournament_id", tournament.id).single();
    if (existing.data) {
      await supabase.from("auction_state").update({ is_active: true }).eq("tournament_id", tournament.id);
    } else {
      await supabase.from("auction_state").insert({ tournament_id: tournament.id, is_active: true });
    }
    await supabase.from("tournaments").update({ status: "auction_live" as any }).eq("id", tournament.id);
    toast.success("Auction started!");
    fetchAuctionState(); onRefresh();
  };

  const stopAuction = async () => {
    await supabase.from("auction_state").update({ is_active: false, current_player_id: null }).eq("tournament_id", tournament.id);
    await supabase.from("tournaments").update({ status: "auction_complete" as any }).eq("id", tournament.id);
    toast.success("Auction stopped!"); fetchAuctionState(); onRefresh();
  };

  const putPlayerOnBid = async (playerId: string) => {
    const player = players.find(p => p.player_id === playerId);
    const basePrice = player?.base_price || 100000;
    await supabase.from("auction_state").update({
      current_player_id: playerId, timer_started_at: new Date().toISOString(),
      highest_bid: basePrice, highest_bidder_team_id: null,
    }).eq("tournament_id", tournament.id);
    setBids([]); toast.success("Player put on bid!"); fetchAuctionState();
  };

  const handleTimerEnd = async () => {
    if (!auctionState) return;
    if (auctionState.highest_bid && auctionState.highest_bid > 0 && auctionState.highest_bidder_team_id) {
      await supabase.from("tournament_players").update({
        auction_status: "sold", sold_to_team_id: auctionState.highest_bidder_team_id, sold_price: auctionState.highest_bid,
      }).eq("tournament_id", tournament.id).eq("player_id", auctionState.current_player_id!);
      const team = teams.find(t => t.id === auctionState.highest_bidder_team_id);
      if (team) {
        await supabase.from("teams").update({ remaining_purse: (team.remaining_purse || tournament.team_purse) - auctionState.highest_bid }).eq("id", team.id);
      }
      toast.success("Player sold!");
    } else {
      toast.info("Player went unsold");
    }
    await supabase.from("auction_state").update({ current_player_id: null, timer_started_at: null, highest_bid: 0, highest_bidder_team_id: null }).eq("tournament_id", tournament.id);
    fetchAuctionState(); onRefresh();
  };

  const skipPlayer = async () => {
    await supabase.from("auction_state").update({ current_player_id: null, timer_started_at: null, highest_bid: 0, highest_bidder_team_id: null }).eq("tournament_id", tournament.id);
    toast.info("Player skipped (unsold)"); fetchAuctionState();
  };

  const currentPlayer = players.find(p => p.player_id === auctionState?.current_player_id);
  const highestBidTeam = teams.find(t => t.id === auctionState?.highest_bidder_team_id);

  if (tournament.status === "completed" || tournament.status === "auction_complete") {
    return (
      <div className="space-y-6">
        <div className="rounded-xl border border-border bg-card p-8 text-center">
          <Gavel className="mx-auto h-10 w-10 text-muted-foreground mb-3" />
          <p className="text-lg font-heading font-bold text-foreground">Auction Complete</p>
        </div>
        <AuctionResults soldPlayers={soldPlayers} unsoldPlayers={unsoldBidded} teams={teams} onPlayerClick={setSelectedPlayer} />
        {selectedPlayer && <PlayerDetailPopup player={selectedPlayer} onClose={() => setSelectedPlayer(null)} />}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-3">
        {!auctionState?.is_active ? (
          <Button onClick={startAuction} className="gradient-primary border-0 text-primary-foreground gap-2 hover:opacity-90">
            <Radio className="h-4 w-4" /> Start Auction
          </Button>
        ) : (
          <Button onClick={stopAuction} variant="destructive" className="gap-2">
            <StopCircle className="h-4 w-4" /> Stop Auction
          </Button>
        )}
      </div>

      {auctionState?.is_active && (
        <>
          <div className="flex items-center justify-between gap-3 rounded-lg bg-destructive/10 px-4 py-2.5">
            <div className="flex items-center gap-2">
              <div className="h-2.5 w-2.5 rounded-full bg-destructive animate-pulse" />
              <span className="text-sm font-semibold text-destructive">AUCTION LIVE</span>
            </div>
            <button
              onClick={() => {
                const url = `${window.location.origin}/auction/live/${tournament.unique_code}`;
                navigator.clipboard.writeText(url);
                toast.success("Spectator link copied!");
              }}
              className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Share Live Link</span>
              <Copy className="h-3.5 w-3.5" />
            </button>
          </div>

          {currentPlayer ? (
            <div className="grid gap-3 sm:gap-4 grid-cols-1 lg:grid-cols-[240px_1fr_240px]">
              {/* LEFT: Player Details */}
              <div className="rounded-xl border border-border bg-card p-4 sm:p-5">
                <h4 className="text-[9px] sm:text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 sm:mb-3">Player Details</h4>
                <div className="flex flex-col items-center text-center">
                  <button onClick={() => setSelectedPlayer(currentPlayer)} className="flex h-16 w-16 items-center justify-center rounded-lg gradient-primary mb-3 hover:opacity-90 transition-opacity">
                    <User className="h-8 w-8 text-primary-foreground" />
                  </button>
                  <div className="font-heading text-lg font-bold text-foreground">{currentPlayer.player_profile?.full_name}</div>
                  <div className="text-sm text-muted-foreground mt-1">{currentPlayer.player_profile?.sports?.join(", ")}</div>
                  <div className="mt-3 space-y-1 text-xs text-muted-foreground w-full">
                    <div className="flex justify-between"><span>Age</span><span className="text-foreground font-medium">{currentPlayer.player_profile?.age || "—"}</span></div>
                    <div className="flex justify-between"><span>Skill</span><span className="text-foreground font-medium">{currentPlayer.skill || "—"}</span></div>
                    <div className="flex justify-between"><span>Base</span><span className="text-foreground font-medium">₹{(currentPlayer.base_price || 100000).toLocaleString()}</span></div>
                  </div>
                </div>
              </div>

              {/* CENTER: Price + Timer */}
              <div className="rounded-xl border border-border bg-card p-4 sm:p-6 flex flex-col items-center justify-center">
                <div className="text-[9px] sm:text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Current Price</div>
                <div className="font-heading text-3xl sm:text-4xl font-bold gradient-text">
                  ₹{(auctionState.highest_bid || 0).toLocaleString()}
                </div>
                <div className="text-sm text-muted-foreground mt-1">
                  {highestBidTeam ? `Leading: ${highestBidTeam.name}` : "No bids yet"}
                </div>
                <div className="mt-4 sm:mt-6 flex items-center gap-2 sm:gap-3">
                  <Timer className="h-5 w-5 sm:h-6 sm:w-6 text-destructive" />
                  <span className={`font-heading text-3xl sm:text-5xl font-bold ${timeLeft <= 10 ? "text-destructive animate-pulse" : "text-foreground"}`}>
                    {timeLeft}s
                  </span>
                </div>
                <div className="mt-4 flex gap-2">
                  <Button variant="outline" size="sm" onClick={skipPlayer} className="gap-1">
                    <SkipForward className="h-4 w-4" /> Skip
                  </Button>
                  <Button variant="outline" size="sm" onClick={handleTimerEnd}>Force Sell</Button>
                </div>
              </div>

              {/* RIGHT: Live Bid Feed */}
              <div className="rounded-xl border border-border bg-card p-4 sm:p-5">
                <h4 className="text-[9px] sm:text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 sm:mb-3">Live Bid Feed</h4>
                {bids.length === 0 ? (
                  <p className="text-sm text-muted-foreground text-center py-4">No bids yet</p>
                ) : (
                  <div className="max-h-60 overflow-y-auto space-y-1.5">
                    {bids.map((bid, i) => {
                      const bidTeam = teams.find(t => t.id === bid.team_id);
                      return (
                        <div key={bid.id} className={`flex items-center justify-between text-sm py-2 px-3 rounded-lg ${i === 0 ? "bg-primary/10 border border-primary/20" : "bg-muted/50"}`}>
                          <span className="text-foreground font-medium truncate">{bidTeam?.name}</span>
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
              <p className="text-muted-foreground">Select a player below to put on bid</p>
            </div>
          )}

          {/* Team Purses */}
          <div>
            <h3 className="font-heading text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3 flex items-center gap-2">
              <Users className="h-4 w-4 text-primary" /> Teams & Purse
            </h3>
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {teams.filter(t => t.status === "approved").map(t => (
                <div key={t.id} className="rounded-lg border border-border bg-card p-3 flex items-center justify-between">
                  <div>
                    <div className="font-medium text-foreground text-sm">{t.name}</div>
                    <div className="text-xs text-muted-foreground">Squad: {players.filter(p => p.sold_to_team_id === t.id).length}/{tournament.squad_limit}</div>
                  </div>
                  <div className="text-right">
                    <div className="font-heading font-bold text-foreground text-sm">₹{((t.remaining_purse || 0) / 100000).toFixed(1)}L</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Available Players */}
          <div>
            <h3 className="font-heading text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3">Available Players ({approvedPlayers.length})</h3>
            <div className="grid gap-2 sm:grid-cols-2">
              {approvedPlayers.map(p => (
                <div key={p.id} className="flex items-center justify-between rounded-lg border border-border bg-card p-3">
                  <button onClick={() => setSelectedPlayer(p)} className="flex items-center gap-2 text-left hover:opacity-80">
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10">
                      <User className="h-4 w-4 text-primary" />
                    </div>
                    <div>
                      <div className="font-medium text-foreground text-sm">{p.player_profile?.full_name}</div>
                      <div className="text-xs text-muted-foreground">{p.skill || "—"} • ₹{(p.base_price || 100000).toLocaleString()}</div>
                    </div>
                  </button>
                  <Button size="sm" onClick={() => putPlayerOnBid(p.player_id)} disabled={!!auctionState.current_player_id}
                    className="gradient-primary border-0 text-primary-foreground text-xs">
                    Bid
                  </Button>
                </div>
              ))}
            </div>
          </div>
        </>
      )}

      {(soldPlayers.length > 0) && (
        <AuctionResults soldPlayers={soldPlayers} unsoldPlayers={unsoldBidded} teams={teams} onPlayerClick={setSelectedPlayer} />
      )}
      {selectedPlayer && <PlayerDetailPopup player={selectedPlayer} onClose={() => setSelectedPlayer(null)} />}
    </div>
  );
}

function AuctionResults({ soldPlayers, unsoldPlayers, teams, onPlayerClick }: {
  soldPlayers: (TournamentPlayer & { player_profile?: Profile })[];
  unsoldPlayers: (TournamentPlayer & { player_profile?: Profile })[];
  teams: Team[];
  onPlayerClick: (p: TournamentPlayer & { player_profile?: Profile }) => void;
}) {
  return (
    <div className="space-y-4">
      {soldPlayers.length > 0 && (
        <div>
          <h3 className="font-heading text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3 flex items-center gap-2">
            <Trophy className="h-4 w-4 text-primary" /> Sold Players ({soldPlayers.length})
          </h3>
          <div className="space-y-2">
            {soldPlayers.map(p => {
              const t = teams.find(t => t.id === p.sold_to_team_id);
              return (
                <button key={p.id} onClick={() => onPlayerClick(p)}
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
    </div>
  );
}
