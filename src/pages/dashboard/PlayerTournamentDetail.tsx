import { useEffect, useState, useCallback } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowLeft, Trophy, Users, Calendar, Eye, RefreshCw, AlertTriangle, LogOut } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import DashboardLayout from "@/components/layout/DashboardLayout";
import type { Tournament, Team, TournamentPlayer, Profile } from "@/hooks/useAuth";
import PlayerAuctionPanel from "@/components/auction/PlayerAuctionPanel";
import AuctionLiveIndicator from "@/components/auction/AuctionLiveIndicator";


export default function PlayerTournamentDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [tournament, setTournament] = useState<Tournament | null>(null);
  const [teams, setTeams] = useState<(Team & { owner_profile?: Profile })[]>([]);
  const [myRegistration, setMyRegistration] = useState<TournamentPlayer | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showWithdraw, setShowWithdraw] = useState(false);
  const [withdrawing, setWithdrawing] = useState(false);

  const fetchData = useCallback(async () => {
    if (!id) return;
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const [tRes, teamsRes, regRes] = await Promise.all([
      supabase.from("tournaments").select("*").eq("id", id).single(),
      supabase.from("teams").select("*").eq("tournament_id", id).eq("status", "approved"),
      supabase.from("tournament_players").select("*").eq("tournament_id", id).eq("player_id", user.id).single(),
    ]);
    setTournament(tRes.data);
    setMyRegistration(regRes.data);
    if (teamsRes.data) {
      const ownerIds = teamsRes.data.map(t => t.owner_id);
      const { data: profiles } = await supabase.from("profiles").select("*").in("user_id", ownerIds);
      setTeams(teamsRes.data.map(t => ({ ...t, owner_profile: profiles?.find(p => p.user_id === t.owner_id) })));
    }
    setLoading(false);
    setRefreshing(false);
  }, [id]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const handleRefresh = () => { setRefreshing(true); fetchData(); };

  const handleWithdraw = async () => {
    if (!myRegistration) return;
    setWithdrawing(true);
    const { error } = await supabase.from("tournament_players").delete().eq("id", myRegistration.id);
    setWithdrawing(false);
    if (error) { toast.error(error.message); return; }
    toast.success("You have withdrawn from this tournament.");
    setShowWithdraw(false);
    navigate("/dashboard/player");
  };

  if (loading) return <DashboardLayout role="player"><div className="flex items-center justify-center py-20"><div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" /></div></DashboardLayout>;
  if (!tournament) return <DashboardLayout role="player"><div className="text-center py-20 text-muted-foreground">Tournament not found</div></DashboardLayout>;

  return (
    <DashboardLayout role="player">
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
        <div className="flex items-center justify-between mb-4">
          <Link to="/dashboard/player" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
            <ArrowLeft className="h-4 w-4" /> Back to Dashboard
          </Link>
          <Button variant="outline" size="icon" onClick={handleRefresh} disabled={refreshing} className="h-9 w-9">
            <RefreshCw className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`} />
          </Button>
        </div>

        {/* Auction Live Indicator */}
        {tournament.status === "auction_live" && (
          <div className="mb-4">
            <AuctionLiveIndicator tournamentName={tournament.name} />
          </div>
        )}

        <div className="flex items-center gap-2 sm:gap-3 flex-wrap">
          <h1 className="font-heading text-xl sm:text-2xl font-bold text-foreground">{tournament.name}</h1>
          <Badge className="text-[10px] sm:text-xs">{tournament.status.replace("_", " ")}</Badge>
        </div>
        <p className="mt-1 text-xs sm:text-sm text-muted-foreground flex items-center gap-2 sm:gap-4 flex-wrap">
          <span className="flex items-center gap-1"><Trophy className="h-3.5 w-3.5 sm:h-4 sm:w-4" />{tournament.sports_type}</span>
          <span className="flex items-center gap-1"><Calendar className="h-3.5 w-3.5 sm:h-4 sm:w-4" />{tournament.start_date} - {tournament.end_date}</span>
        </p>


        {myRegistration && (
          <div className="mt-6 rounded-xl border border-border bg-card p-4 shadow-sm">
            <div className="flex items-center justify-between">
              <h3 className="font-heading text-sm font-semibold text-muted-foreground uppercase">Your Status</h3>
              {myRegistration.auction_status !== "sold" && tournament.status !== "auction_live" && (
                <Button size="sm" variant="destructive" onClick={() => setShowWithdraw(true)} className="gap-1 text-xs">
                  <LogOut className="h-3 w-3" /> Withdraw
                </Button>
              )}
            </div>
            <div className="mt-2 flex items-center gap-4">
              <Badge variant={myRegistration.status === "approved" ? "default" : myRegistration.status === "rejected" ? "destructive" : "secondary"}>
                Registration: {myRegistration.status}
              </Badge>
              {myRegistration.auction_status === "sold" && (
                <span className="text-sm font-medium text-foreground">Sold for ₹{(myRegistration.sold_price || 0).toLocaleString()}</span>
              )}
              {myRegistration.auction_status === "unsold" && tournament.status === "auction_complete" && (
                <Badge variant="secondary">Unsold</Badge>
              )}
            </div>
          </div>
        )}

        <Tabs defaultValue="teams" className="mt-6 sm:mt-8">
          <TabsList className="h-auto gap-1">
            <TabsTrigger value="teams" className="text-xs sm:text-sm">Teams ({teams.length})</TabsTrigger>
            <TabsTrigger value="auction" className="text-xs sm:text-sm"><Eye className="h-3.5 w-3.5 sm:h-4 sm:w-4 mr-1" /> Live Auction</TabsTrigger>
          </TabsList>

          <TabsContent value="teams" className="mt-4">
            {teams.length === 0 ? (
              <div className="rounded-xl border-2 border-dashed border-border py-12 text-center text-muted-foreground">No approved teams yet.</div>
            ) : (
              <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
                {teams.map(team => (
                  <div key={team.id} className="rounded-xl border border-border bg-card p-5 shadow-sm flex flex-col min-h-[180px]">
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-muted"><Users className="h-5 w-5 text-primary" /></div>
                    </div>
                    <div className="flex-1">
                      <div className="font-heading font-semibold text-foreground">{team.name}</div>
                      <p className="text-sm text-muted-foreground mt-1">Owner: {team.owner_profile?.full_name}</p>
                    </div>
                    <div className="mt-auto pt-3 border-t border-border text-xs text-muted-foreground">
                      Purse: ₹{((team.remaining_purse || 0) / 100000).toFixed(1)}L
                    </div>
                  </div>
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="auction" className="mt-4">
            <PlayerAuctionPanel tournament={tournament} />
          </TabsContent>
        </Tabs>
        {/* Withdraw Confirmation */}
        {showWithdraw && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/40 p-4" onClick={() => setShowWithdraw(false)}>
            <div className="w-full max-w-md rounded-xl border border-border bg-card p-6 shadow-lg" onClick={e => e.stopPropagation()}>
              <div className="flex items-center gap-2 mb-4">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-destructive/10">
                  <LogOut className="h-5 w-5 text-destructive" />
                </div>
                <h3 className="font-heading text-lg font-bold text-foreground">Withdraw from Tournament</h3>
              </div>
              <p className="text-sm text-muted-foreground">
                Are you sure you want to withdraw from <strong className="text-foreground">{tournament.name}</strong>? This will remove your registration completely.
              </p>
              <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-3 mt-4">
                <div className="flex items-start gap-2">
                  <AlertTriangle className="h-4 w-4 text-destructive mt-0.5 shrink-0" />
                  <p className="text-xs text-muted-foreground">
                    <strong className="text-foreground">Warning:</strong> Penalties may apply by Digiauction team or the Tournament organizer for withdrawing after registration. Contact the organizer before proceeding.
                  </p>
                </div>
              </div>
              <div className="flex justify-end gap-3 mt-5">
                <Button variant="outline" onClick={() => setShowWithdraw(false)}>Cancel</Button>
                <Button variant="destructive" onClick={handleWithdraw} disabled={withdrawing}>
                  {withdrawing ? "Withdrawing..." : "Confirm Withdrawal"}
                </Button>
              </div>
            </div>
          </div>
        )}
      </motion.div>
    </DashboardLayout>
  );
}
