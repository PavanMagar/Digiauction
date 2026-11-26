import { useEffect, useState, useCallback } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowLeft, Users, User, Wallet, Trophy, Edit, Save, Trash2, RefreshCw, AlertTriangle, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import DashboardLayout from "@/components/layout/DashboardLayout";
import type { Tournament, Team, TournamentPlayer, Profile } from "@/hooks/useAuth";
import TeamAuctionPanel from "@/components/auction/TeamAuctionPanel";
import AuctionLiveIndicator from "@/components/auction/AuctionLiveIndicator";


export default function TeamDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [team, setTeam] = useState<Team | null>(null);
  const [tournament, setTournament] = useState<Tournament | null>(null);
  const [squad, setSquad] = useState<(TournamentPlayer & { player_profile?: Profile })[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [editing, setEditing] = useState(false);
  const [editForm, setEditForm] = useState({ name: "", description: "" });
  const [saving, setSaving] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  const fetchData = useCallback(async () => {
    if (!id) return;
    const { data: teamData } = await supabase.from("teams").select("*").eq("id", id).single();
    setTeam(teamData);
    if (teamData) {
      const { data: tData } = await supabase.from("tournaments").select("*").eq("id", teamData.tournament_id).single();
      setTournament(tData);
      const { data: soldPlayers } = await supabase.from("tournament_players").select("*").eq("tournament_id", teamData.tournament_id).eq("sold_to_team_id", id);
      if (soldPlayers && soldPlayers.length > 0) {
        const playerIds = soldPlayers.map(p => p.player_id);
        const { data: profiles } = await supabase.from("profiles").select("*").in("user_id", playerIds);
        setSquad(soldPlayers.map(p => ({ ...p, player_profile: profiles?.find(pr => pr.user_id === p.player_id) })));
      } else { setSquad([]); }
    }
    setLoading(false);
    setRefreshing(false);
  }, [id]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const handleRefresh = () => { setRefreshing(true); fetchData(); };
  const startEditing = () => { if (!team) return; setEditForm({ name: team.name, description: team.description || "" }); setEditing(true); };

  const saveEdit = async () => {
    if (!id) return;
    setSaving(true);
    const { error } = await supabase.from("teams").update({ name: editForm.name, description: editForm.description }).eq("id", id);
    setSaving(false);
    if (error) toast.error(error.message);
    else { toast.success("Team updated!"); setEditing(false); fetchData(); }
  };

  const deleteTeam = async () => {
    if (!id || !team) return;
    await supabase.from("auction_bids").delete().eq("team_id", id);
    await supabase.from("tournament_players").update({ sold_to_team_id: null, sold_price: null, auction_status: "unsold" as any }).eq("sold_to_team_id", id);
    const { error } = await supabase.from("teams").delete().eq("id", id);
    if (error) toast.error(error.message);
    else { toast.success("Team deleted!"); navigate("/dashboard/team-owner"); }
  };

  if (loading) return <DashboardLayout role="team_owner"><div className="flex items-center justify-center py-20"><div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" /></div></DashboardLayout>;
  if (!team) return <DashboardLayout role="team_owner"><div className="text-center py-20 text-muted-foreground">Team not found</div></DashboardLayout>;

  return (
    <DashboardLayout role="team_owner">
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
        <div className="flex items-center justify-between mb-4">
          <Link to="/dashboard/team-owner" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
            <ArrowLeft className="h-4 w-4" /> Back to Dashboard
          </Link>
          <Button variant="outline" size="icon" onClick={handleRefresh} disabled={refreshing} className="h-9 w-9">
            <RefreshCw className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`} />
          </Button>
        </div>

        {/* Auction Live Indicator */}
        {tournament?.status === "auction_live" && (
          <div className="mb-4">
            <AuctionLiveIndicator tournamentName={tournament.name} />
          </div>
        )}

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2 sm:gap-3 flex-wrap">
            <h1 className="font-heading text-xl sm:text-2xl font-bold text-foreground">{team.name}</h1>
            <Badge variant={team.status === "approved" ? "default" : team.status === "rejected" ? "destructive" : "secondary"} className="text-[10px] sm:text-xs">{team.status}</Badge>
          </div>
          <div className="flex gap-2">
            {!editing ? (
              <Button variant="outline" size="sm" onClick={startEditing} className="gap-1"><Edit className="h-4 w-4" /> Edit</Button>
            ) : (
              <>
                <Button size="sm" onClick={saveEdit} disabled={saving} className="gap-1 gradient-primary border-0 text-primary-foreground"><Save className="h-4 w-4" /> {saving ? "Saving..." : "Save"}</Button>
                <Button size="sm" variant="outline" onClick={() => setEditing(false)}>Cancel</Button>
              </>
            )}
          </div>
        </div>

        {editing && (
          <div className="mt-4 rounded-xl border border-border bg-card p-4 grid gap-4 sm:grid-cols-2 shadow-sm">
            <div><Label>Team Name</Label><Input value={editForm.name} onChange={e => setEditForm({ ...editForm, name: e.target.value })} /></div>
            <div><Label>Description</Label><Input value={editForm.description} onChange={e => setEditForm({ ...editForm, description: e.target.value })} /></div>
          </div>
        )}

        {tournament && <p className="mt-1 text-sm text-muted-foreground">Tournament: {tournament.name} • {tournament.sports_type}</p>}


        <div className="mt-4 sm:mt-6 grid gap-3 sm:gap-4 grid-cols-3">
          <div className="rounded-lg sm:rounded-xl border border-border bg-card p-3 sm:p-4 text-center shadow-sm">
            <Wallet className="mx-auto h-5 w-5 sm:h-6 sm:w-6 text-primary mb-1" />
            <div className="font-heading text-base sm:text-xl font-bold text-foreground">₹{((team.remaining_purse || 0) / 100000).toFixed(1)}L</div>
            <div className="text-[10px] sm:text-xs text-muted-foreground">Remaining Purse</div>
          </div>
          <div className="rounded-lg sm:rounded-xl border border-border bg-card p-3 sm:p-4 text-center shadow-sm">
            <Users className="mx-auto h-5 w-5 sm:h-6 sm:w-6 text-primary mb-1" />
            <div className="font-heading text-base sm:text-xl font-bold text-foreground">{squad.length}/{tournament?.squad_limit || 0}</div>
            <div className="text-[10px] sm:text-xs text-muted-foreground">Squad Size</div>
          </div>
          <div className="rounded-lg sm:rounded-xl border border-border bg-card p-3 sm:p-4 text-center shadow-sm">
            <Trophy className="mx-auto h-5 w-5 sm:h-6 sm:w-6 text-primary mb-1" />
            <div className="font-heading text-base sm:text-xl font-bold text-foreground">₹{squad.reduce((sum, p) => sum + (p.sold_price || 0), 0).toLocaleString()}</div>
            <div className="text-[10px] sm:text-xs text-muted-foreground">Total Spent</div>
          </div>
        </div>

        <Tabs defaultValue="squad" className="mt-6 sm:mt-8">
          <TabsList className="h-auto gap-1">
            <TabsTrigger value="squad" className="text-xs sm:text-sm">Squad ({squad.length})</TabsTrigger>
            <TabsTrigger value="auction" className="text-xs sm:text-sm">Auction</TabsTrigger>
            <TabsTrigger value="settings" className="text-xs sm:text-sm">Settings</TabsTrigger>
          </TabsList>

           <TabsContent value="squad" className="mt-4">
            {squad.length === 0 ? (
              <div className="rounded-xl border-2 border-dashed border-border py-12 text-center text-muted-foreground">No players in squad yet. Acquire players through the auction.</div>
            ) : (
              <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
                {squad.map(p => (
                  <div key={p.id} className="rounded-xl border border-border bg-card p-5 shadow-sm flex flex-col min-h-[180px]">
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-muted">
                        <User className="h-5 w-5 text-primary" />
                      </div>
                      <span className="text-sm font-bold text-primary">₹{(p.sold_price || 0).toLocaleString()}</span>
                    </div>
                    <div className="flex-1">
                      <div className="font-heading font-semibold text-foreground">{p.player_profile?.full_name}</div>
                      <p className="text-sm text-muted-foreground mt-1">{p.player_profile?.sports?.join(", ")}{p.skill && ` • ${p.skill}`}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="auction" className="mt-4">
            {tournament && team.status === "approved" ? (
              <TeamAuctionPanel tournament={tournament} team={team} onRefresh={fetchData} />
            ) : (
              <div className="rounded-xl border-2 border-dashed border-border py-12 text-center text-muted-foreground">
                {team.status !== "approved" ? "Your team must be approved by the organizer to participate in the auction." : "Auction is not available yet."}
              </div>
            )}
          </TabsContent>

          <TabsContent value="settings" className="mt-4">
            <div className="rounded-xl border border-destructive/30 bg-destructive/5 p-6 space-y-5">
              {/* Withdraw from tournament */}
              <div>
                <h4 className="font-heading text-sm font-semibold text-foreground">Withdraw from Tournament</h4>
                <p className="text-sm text-muted-foreground mt-1">Remove your team from this tournament.</p>
                <div className="rounded-lg border border-accent/30 bg-accent/5 p-3 mt-2">
                  <div className="flex items-start gap-2">
                    <AlertTriangle className="h-4 w-4 text-accent mt-0.5 shrink-0" />
                    <p className="text-xs text-muted-foreground">
                      <strong className="text-foreground">Warning:</strong> Penalties may apply by Digiauction team or the Tournament organizer for withdrawing after registration. Contact the organizer before proceeding.
                    </p>
                  </div>
                </div>
                {!showDeleteConfirm ? (
                  <Button variant="destructive" size="sm" onClick={() => setShowDeleteConfirm(true)} className="mt-3 gap-1"><LogOut className="h-4 w-4" /> Withdraw & Delete Team</Button>
                ) : (
                  <div className="mt-3 flex gap-2">
                    <Button variant="destructive" size="sm" onClick={deleteTeam}>Yes, Withdraw</Button>
                    <Button variant="outline" size="sm" onClick={() => setShowDeleteConfirm(false)}>Cancel</Button>
                  </div>
                )}
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </motion.div>
    </DashboardLayout>
  );
}
