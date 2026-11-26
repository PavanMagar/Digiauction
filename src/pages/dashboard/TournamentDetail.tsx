import { useEffect, useState } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowLeft, Copy, Users, User, Trophy, Calendar, MapPin, Check, X, Radio, Trash2, Edit, Save, RefreshCw, AlertTriangle, IdCard, Shield, Info, UserMinus, Eye, BarChart3 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import DashboardLayout from "@/components/layout/DashboardLayout";
import type { Tournament, Team, TournamentPlayer, Profile } from "@/hooks/useAuth";
import AuctionControlPanel from "@/components/auction/AuctionControlPanel";
import AuctionLiveIndicator from "@/components/auction/AuctionLiveIndicator";
import TournamentAnalytics from "@/components/analytics/TournamentAnalytics";

export default function TournamentDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [tournament, setTournament] = useState<Tournament | null>(null);
  const [teams, setTeams] = useState<(Team & { owner_profile?: Profile })[]>([]);
  const [players, setPlayers] = useState<(TournamentPlayer & { player_profile?: Profile })[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [bids, setBids] = useState<{ bid_amount: number; team_id: string; player_id: string; created_at: string }[]>([]);
  const [editing, setEditing] = useState(false);
  const [editForm, setEditForm] = useState<any>({});
  const [saving, setSaving] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  // Approval confirmation states
  const [approvalTarget, setApprovalTarget] = useState<{ type: "team" | "player"; id: string; tpId?: string; name: string; code?: string; details: Record<string, string> } | null>(null);
  const [approvalAction, setApprovalAction] = useState<"approved" | "rejected">("approved");

  // Info popup & remove states
  const [infoTarget, setInfoTarget] = useState<{ type: "team" | "player"; name: string; details: Record<string, string> } | null>(null);
  const [removeTarget, setRemoveTarget] = useState<{ type: "team" | "player"; id: string; tpId?: string; name: string } | null>(null);

  const fetchData = async () => {
    if (!id) return;
    const [tRes, teamsRes, playersRes, bidsRes] = await Promise.all([
      supabase.from("tournaments").select("*").eq("id", id).single(),
      supabase.from("teams").select("*").eq("tournament_id", id),
      supabase.from("tournament_players").select("*").eq("tournament_id", id),
      supabase.from("auction_bids").select("*").eq("tournament_id", id),
    ]);
    setBids(bidsRes.data || []);
    setTournament(tRes.data);
    if (teamsRes.data) {
      const ownerIds = teamsRes.data.map(t => t.owner_id);
      const { data: ownerProfiles } = await supabase.from("profiles").select("*").in("user_id", ownerIds);
      setTeams(teamsRes.data.map(t => ({ ...t, owner_profile: ownerProfiles?.find(p => p.user_id === t.owner_id) })));
    }
    if (playersRes.data) {
      const playerIds = playersRes.data.map(p => p.player_id);
      const { data: playerProfiles } = await supabase.from("profiles").select("*").in("user_id", playerIds);
      setPlayers(playersRes.data.map(p => ({ ...p, player_profile: playerProfiles?.find(pr => pr.user_id === p.player_id) })));
    }
    setLoading(false);
    setRefreshing(false);
  };

  useEffect(() => { fetchData(); }, [id]);

  const handleRefresh = () => { setRefreshing(true); fetchData(); };

  // Show confirmation popup before approving/rejecting
  const showApprovalConfirm = (type: "team" | "player", action: "approved" | "rejected", item: any) => {
    if (type === "team") {
      setApprovalTarget({
        type: "team", id: item.id, name: item.name, code: item.unique_code,
        details: {
          "Owner": item.owner_profile?.full_name || "Unknown",
          "Sport": item.sports_type,
          "Team Code": item.unique_code,
          "Description": item.description || "—",
        }
      });
    } else {
      setApprovalTarget({
        type: "player", id: item.player_id, tpId: item.id, name: item.player_profile?.full_name || "Unknown",
        code: item.player_profile?.player_code || "—",
        details: {
          "Player ID": item.player_profile?.player_code || "—",
          "Sports": item.player_profile?.sports?.join(", ") || "—",
          "Age": item.player_profile?.age?.toString() || "—",
          "Skill": item.skill || "—",
          "Base Price": `₹${(item.base_price || 100000).toLocaleString()}`,
        }
      });
    }
    setApprovalAction(action);
  };

  const confirmApproval = async () => {
    if (!approvalTarget) return;
    if (approvalTarget.type === "team") {
      const { error } = await supabase.from("teams").update({
        status: approvalAction, ...(approvalAction === "approved" && tournament ? { remaining_purse: tournament.team_purse } : {}),
      }).eq("id", approvalTarget.id);
      if (error) toast.error(error.message);
      else toast.success(`Team ${approvalAction}`);
    } else {
      const { error } = await supabase.from("tournament_players").update({ status: approvalAction }).eq("id", approvalTarget.tpId!);
      if (error) toast.error(error.message);
      else toast.success(`Player ${approvalAction}`);
    }
    setApprovalTarget(null);
    fetchData();
  };

  const showInfo = (type: "team" | "player", item: any) => {
    if (type === "team") {
      setInfoTarget({
        type: "team", name: item.name,
        details: {
          "Team Name": item.name,
          "Team Code": item.unique_code,
          "Owner": item.owner_profile?.full_name || "Unknown",
          "Owner Email": item.owner_profile?.email || "—",
          "Sport": item.sports_type,
          "Description": item.description || "—",
          "Status": item.status,
          ...(item.status === "approved" ? { "Remaining Purse": `₹${((item.remaining_purse || 0) / 100000).toFixed(1)}L` } : {}),
        }
      });
    } else {
      setInfoTarget({
        type: "player", name: item.player_profile?.full_name || "Unknown",
        details: {
          "Full Name": item.player_profile?.full_name || "Unknown",
          "Player ID": item.player_profile?.player_code || "—",
          "Email": item.player_profile?.email || "—",
          "Sports": item.player_profile?.sports?.join(", ") || "—",
          "Age": item.player_profile?.age?.toString() || "—",
          "Skill": item.skill || item.player_profile?.skill || "—",
          "Experience": item.player_profile?.experience || "—",
          "Base Price": `₹${(item.base_price || 100000).toLocaleString()}`,
          "Status": item.status,
          ...(item.auction_status === "sold" ? { "Sold Price": `₹${(item.sold_price || 0).toLocaleString()}` } : {}),
        }
      });
    }
  };

  const confirmRemove = async () => {
    if (!removeTarget) return;
    if (removeTarget.type === "team") {
      // Remove team's auction bids, unsold players, then delete team
      await supabase.from("auction_bids").delete().eq("team_id", removeTarget.id);
      await supabase.from("tournament_players").update({ sold_to_team_id: null, sold_price: null, auction_status: "unsold" as any }).eq("sold_to_team_id", removeTarget.id);
      const { error } = await supabase.from("teams").delete().eq("id", removeTarget.id);
      if (error) toast.error(error.message);
      else toast.success(`Team "${removeTarget.name}" removed from tournament`);
    } else {
      const { error } = await supabase.from("tournament_players").delete().eq("id", removeTarget.tpId!);
      if (error) toast.error(error.message);
      else toast.success(`Player "${removeTarget.name}" removed from tournament`);
    }
    setRemoveTarget(null);
    fetchData();
  };

  const copyCode = () => {
    if (tournament) { navigator.clipboard.writeText(tournament.unique_code); toast.success("Tournament code copied!"); }
  };

  const updateStatus = async (status: string) => {
    if (!id) return;
    const { error } = await supabase.from("tournaments").update({ status: status as any }).eq("id", id);
    if (error) toast.error(error.message);
    else { toast.success(`Status updated to ${status}`); fetchData(); }
  };

  const startEditing = () => {
    if (!tournament) return;
    setEditForm({
      name: tournament.name, location: tournament.location || "", start_date: tournament.start_date, end_date: tournament.end_date,
      auction_date: tournament.auction_date || "", auction_time: tournament.auction_time || "",
      team_limit: tournament.team_limit, team_purse: tournament.team_purse, squad_limit: tournament.squad_limit,
      player_limit: tournament.player_limit, player_min_age: tournament.player_min_age || "", player_max_age: tournament.player_max_age || "",
    });
    setEditing(true);
  };

  const saveEdit = async () => {
    if (!id) return;
    setSaving(true);
    const { error } = await supabase.from("tournaments").update({
      name: editForm.name, location: editForm.location, start_date: editForm.start_date, end_date: editForm.end_date,
      auction_date: editForm.auction_date || null, auction_time: editForm.auction_time || null,
      team_limit: parseInt(editForm.team_limit), team_purse: parseInt(editForm.team_purse),
      squad_limit: parseInt(editForm.squad_limit), player_limit: parseInt(editForm.player_limit),
      player_min_age: parseInt(editForm.player_min_age) || null, player_max_age: parseInt(editForm.player_max_age) || null,
    }).eq("id", id);
    setSaving(false);
    if (error) toast.error(error.message);
    else { toast.success("Tournament updated!"); setEditing(false); fetchData(); }
  };

  const deleteTournament = async () => {
    if (!id) return;
    await supabase.from("auction_bids").delete().eq("tournament_id", id);
    await supabase.from("auction_state").delete().eq("tournament_id", id);
    await supabase.from("tournament_players").delete().eq("tournament_id", id);
    await supabase.from("teams").delete().eq("tournament_id", id);
    const { error } = await supabase.from("tournaments").delete().eq("id", id);
    if (error) toast.error(error.message);
    else { toast.success("Tournament deleted!"); navigate("/dashboard/organizer"); }
  };

  if (loading) return <DashboardLayout role="organizer"><div className="flex items-center justify-center py-20"><div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" /></div></DashboardLayout>;
  if (!tournament) return <DashboardLayout role="organizer"><div className="text-center py-20 text-muted-foreground">Tournament not found</div></DashboardLayout>;

  const statusColors: Record<string, string> = {
    draft: "bg-muted text-muted-foreground", registration: "bg-accent/15 text-accent",
    auction_live: "bg-destructive/15 text-destructive", auction_complete: "bg-secondary/15 text-secondary",
    completed: "bg-primary/15 text-primary",
  };

  return (
    <DashboardLayout role="organizer">
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
        <div className="flex items-center justify-between mb-4">
          <Link to="/dashboard/organizer" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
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

        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <div className="flex items-center gap-3">
              <h1 className="font-heading text-xl sm:text-2xl font-bold text-foreground">{tournament.name}</h1>
              <span className={`rounded-full px-2.5 py-0.5 text-[10px] sm:text-xs font-medium ${statusColors[tournament.status]}`}>
                {tournament.status.replace("_", " ").toUpperCase()}
              </span>
            </div>
            <div className="mt-1.5 sm:mt-2 flex flex-wrap items-center gap-2 sm:gap-4 text-xs sm:text-sm text-muted-foreground">
              <span className="flex items-center gap-1"><Trophy className="h-3.5 w-3.5 sm:h-4 sm:w-4" /> {tournament.sports_type}</span>
              <span className="flex items-center gap-1"><MapPin className="h-3.5 w-3.5 sm:h-4 sm:w-4" /> {tournament.location}</span>
              <span className="flex items-center gap-1"><Calendar className="h-3.5 w-3.5 sm:h-4 sm:w-4" /> {tournament.start_date} - {tournament.end_date}</span>
            </div>
          </div>
          <div className="flex items-center gap-2 rounded-lg border border-border bg-card px-2.5 sm:px-3 py-1.5 sm:py-2 shadow-sm">
            <span className="text-xs sm:text-sm font-mono font-bold text-foreground">{tournament.unique_code}</span>
            <button onClick={copyCode} className="text-primary hover:text-primary/80"><Copy className="h-3.5 w-3.5 sm:h-4 sm:w-4" /></button>
          </div>
        </div>


        <div className="mt-4 sm:mt-6 grid gap-3 sm:gap-4 grid-cols-2 sm:grid-cols-4">
          {[
            { label: "Teams", value: `${teams.filter(t => t.status === "approved").length}/${tournament.team_limit}` },
            { label: "Players", value: `${players.filter(p => p.status === "approved").length}/${tournament.player_limit}` },
            { label: "Purse/Team", value: `₹${(tournament.team_purse / 100000).toFixed(1)}L` },
            { label: "Squad Limit", value: tournament.squad_limit },
          ].map(s => (
            <div key={s.label} className="rounded-lg sm:rounded-xl border border-border bg-card p-3 sm:p-4 text-center shadow-sm">
              <div className="font-heading text-base sm:text-xl font-bold text-foreground">{s.value}</div>
              <div className="text-[10px] sm:text-xs text-muted-foreground">{s.label}</div>
            </div>
          ))}
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          {tournament.status === "registration" && (
            <Button onClick={() => updateStatus("auction_live")} className="gradient-primary border-0 text-primary-foreground gap-2 hover:opacity-90">
              <Radio className="h-4 w-4" /> Start Auction
            </Button>
          )}
          {tournament.status === "auction_complete" && (
            <Button onClick={() => updateStatus("completed")} variant="outline">Mark Completed</Button>
          )}
        </div>

        <Tabs defaultValue="teams" className="mt-6 sm:mt-8">
          <TabsList className="flex-wrap h-auto gap-1">
            <TabsTrigger value="teams" className="text-xs sm:text-sm">Teams ({teams.length})</TabsTrigger>
            <TabsTrigger value="players" className="text-xs sm:text-sm">Players ({players.length})</TabsTrigger>
            <TabsTrigger value="auction" className="text-xs sm:text-sm">Auction</TabsTrigger>
            <TabsTrigger value="analytics" className="text-xs sm:text-sm"><BarChart3 className="h-3 w-3 mr-1" />Analytics</TabsTrigger>
            <TabsTrigger value="settings" className="text-xs sm:text-sm">Settings</TabsTrigger>
          </TabsList>

          <TabsContent value="teams" className="mt-4">
            {teams.length === 0 ? (
              <div className="rounded-xl border-2 border-dashed border-border py-12 text-center text-muted-foreground">
                No teams have joined yet. Share your code: <strong>{tournament.unique_code}</strong>
              </div>
            ) : (
              <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
                {teams.map(team => (
                  <div key={team.id} className="group rounded-xl border border-border bg-card shadow-sm flex flex-col min-h-[200px] sm:min-h-[240px] overflow-hidden">
                    <div className="p-4 sm:p-5 flex flex-col flex-1">
                      <div className="flex items-center justify-between mb-2 sm:mb-3">
                        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10">
                          <Users className="h-5 w-5 text-primary" />
                        </div>
                        <Badge variant={team.status === "approved" ? "default" : team.status === "rejected" ? "destructive" : "secondary"}>{team.status}</Badge>
                      </div>
                      <div className="flex-1">
                        <div className="font-heading font-bold text-foreground text-base">{team.name}</div>
                        <p className="text-sm text-muted-foreground mt-1">Owner: {team.owner_profile?.full_name || "Unknown"}</p>
                        <p className="text-xs text-muted-foreground mt-1 font-mono bg-muted inline-block px-1.5 py-0.5 rounded">Code: {team.unique_code}</p>
                        {team.status === "approved" && <p className="text-xs text-muted-foreground mt-1">Purse: ₹{((team.remaining_purse || 0) / 100000).toFixed(1)}L</p>}
                      </div>
                    </div>
                    <div className="mt-auto border-t border-border bg-muted/30 px-5 py-3 flex gap-2">
                      {team.status === "pending" ? (
                        <>
                          <Button size="sm" onClick={() => showApprovalConfirm("team", "approved", team)} className="flex-1 gap-1 gradient-primary border-0 text-primary-foreground text-xs"><Check className="h-3 w-3" /> Approve</Button>
                          <Button size="sm" variant="destructive" onClick={() => showApprovalConfirm("team", "rejected", team)} className="flex-1 gap-1 text-xs"><X className="h-3 w-3" /> Reject</Button>
                        </>
                      ) : (
                        <>
                          <Button size="sm" variant="outline" onClick={() => showInfo("team", team)} className="flex-1 gap-1 text-xs"><Eye className="h-3 w-3" /> Info</Button>
                          <Button size="sm" variant="destructive" onClick={() => setRemoveTarget({ type: "team", id: team.id, name: team.name })} className="flex-1 gap-1 text-xs"><UserMinus className="h-3 w-3" /> Remove</Button>
                        </>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="players" className="mt-4">
            {players.length === 0 ? (
              <div className="rounded-xl border-2 border-dashed border-border py-12 text-center text-muted-foreground">No players have registered yet.</div>
            ) : (
              <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
                {players.map(tp => (
                  <div key={tp.id} className="group rounded-xl border border-border bg-card shadow-sm flex flex-col min-h-[200px] sm:min-h-[240px] overflow-hidden">
                    <div className="p-4 sm:p-5 flex flex-col flex-1">
                      <div className="flex items-center justify-between mb-2 sm:mb-3">
                        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10">
                          <User className="h-5 w-5 text-primary" />
                        </div>
                        <Badge variant={tp.status === "approved" ? "default" : tp.status === "rejected" ? "destructive" : "secondary"}>{tp.status}</Badge>
                      </div>
                      <div className="flex-1">
                        <div className="font-heading font-bold text-foreground text-base">{tp.player_profile?.full_name || "Unknown"}</div>
                        <span className="inline-block mt-1 text-xs font-mono text-muted-foreground bg-muted px-1.5 py-0.5 rounded">
                          ID: {tp.player_profile?.player_code || "—"}
                        </span>
                        <div className="mt-2 space-y-0.5 text-xs text-muted-foreground">
                          <p>Age: {tp.player_profile?.age || "—"}{tp.skill ? ` • ${tp.skill}` : ""}</p>
                          <p>Base: ₹{(tp.base_price || 100000).toLocaleString()}</p>
                          {tp.auction_status === "sold" && <p className="text-primary font-semibold">Sold: ₹{tp.sold_price?.toLocaleString()}</p>}
                        </div>
                      </div>
                    </div>
                    <div className="mt-auto border-t border-border bg-muted/30 px-5 py-3 flex gap-2">
                      {tp.status === "pending" ? (
                        <>
                          <Button size="sm" onClick={() => showApprovalConfirm("player", "approved", tp)} className="flex-1 gap-1 gradient-primary border-0 text-primary-foreground text-xs"><Check className="h-3 w-3" /> Approve</Button>
                          <Button size="sm" variant="destructive" onClick={() => showApprovalConfirm("player", "rejected", tp)} className="flex-1 gap-1 text-xs"><X className="h-3 w-3" /> Reject</Button>
                        </>
                      ) : (
                        <>
                          <Button size="sm" variant="outline" onClick={() => showInfo("player", tp)} className="flex-1 gap-1 text-xs"><Eye className="h-3 w-3" /> Info</Button>
                          <Button size="sm" variant="destructive" onClick={() => setRemoveTarget({ type: "player", id: tp.player_id, tpId: tp.id, name: tp.player_profile?.full_name || "Unknown" })} className="flex-1 gap-1 text-xs"><UserMinus className="h-3 w-3" /> Remove</Button>
                        </>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="auction" className="mt-4">
            <AuctionControlPanel tournament={tournament} teams={teams} players={players} onRefresh={fetchData} />
          </TabsContent>

          <TabsContent value="analytics" className="mt-4">
            <TournamentAnalytics tournament={tournament} teams={teams} players={players} bids={bids} />
          </TabsContent>

          <TabsContent value="settings" className="mt-4">
            <div className="rounded-xl border border-border bg-card p-6 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-heading text-lg font-semibold text-foreground">Tournament Settings</h3>
                {!editing ? (
                  <Button variant="outline" size="sm" onClick={startEditing} className="gap-1"><Edit className="h-4 w-4" /> Edit</Button>
                ) : (
                  <div className="flex gap-2">
                    <Button size="sm" onClick={saveEdit} disabled={saving} className="gap-1 gradient-primary border-0 text-primary-foreground"><Save className="h-4 w-4" /> {saving ? "Saving..." : "Save"}</Button>
                    <Button size="sm" variant="outline" onClick={() => setEditing(false)}>Cancel</Button>
                  </div>
                )}
              </div>

              {!editing ? (
                <div className="grid gap-4 sm:grid-cols-2 text-sm">
                  <div><span className="text-muted-foreground">Sport:</span> <span className="font-medium text-foreground ml-1">{tournament.sports_type}</span></div>
                  <div><span className="text-muted-foreground">Location:</span> <span className="font-medium text-foreground ml-1">{tournament.location}</span></div>
                  <div><span className="text-muted-foreground">Auction Date:</span> <span className="font-medium text-foreground ml-1">{tournament.auction_date || "TBD"}</span></div>
                  <div><span className="text-muted-foreground">Auction Time:</span> <span className="font-medium text-foreground ml-1">{tournament.auction_time || "TBD"}</span></div>
                  <div><span className="text-muted-foreground">Team Purse:</span> <span className="font-medium text-foreground ml-1">₹{tournament.team_purse.toLocaleString()}</span></div>
                  <div><span className="text-muted-foreground">Squad Limit:</span> <span className="font-medium text-foreground ml-1">{tournament.squad_limit}</span></div>
                  <div><span className="text-muted-foreground">Player Age Range:</span> <span className="font-medium text-foreground ml-1">{tournament.player_min_age} - {tournament.player_max_age}</span></div>
                </div>
              ) : (
                <div className="grid gap-4 sm:grid-cols-2">
                  <div><Label>Name</Label><Input value={editForm.name} onChange={e => setEditForm({ ...editForm, name: e.target.value })} /></div>
                  <div><Label>Location</Label><Input value={editForm.location} onChange={e => setEditForm({ ...editForm, location: e.target.value })} /></div>
                  <div><Label>Start Date</Label><Input type="date" value={editForm.start_date} onChange={e => setEditForm({ ...editForm, start_date: e.target.value })} /></div>
                  <div><Label>End Date</Label><Input type="date" value={editForm.end_date} onChange={e => setEditForm({ ...editForm, end_date: e.target.value })} /></div>
                  <div><Label>Auction Date</Label><Input type="date" value={editForm.auction_date} onChange={e => setEditForm({ ...editForm, auction_date: e.target.value })} /></div>
                  <div><Label>Auction Time</Label><Input type="time" value={editForm.auction_time} onChange={e => setEditForm({ ...editForm, auction_time: e.target.value })} /></div>
                  <div><Label>Team Purse (₹)</Label><Input type="number" value={editForm.team_purse} onChange={e => setEditForm({ ...editForm, team_purse: e.target.value })} /></div>
                  <div><Label>Squad Limit</Label><Input type="number" value={editForm.squad_limit} onChange={e => setEditForm({ ...editForm, squad_limit: e.target.value })} /></div>
                  <div><Label>Team Limit</Label><Input type="number" value={editForm.team_limit} onChange={e => setEditForm({ ...editForm, team_limit: e.target.value })} /></div>
                  <div><Label>Player Limit</Label><Input type="number" value={editForm.player_limit} onChange={e => setEditForm({ ...editForm, player_limit: e.target.value })} /></div>
                </div>
              )}

              <div className="mt-6 pt-6 border-t border-border">
                <h4 className="font-heading text-sm font-semibold text-destructive">Danger Zone</h4>
                <p className="text-sm text-muted-foreground mt-1">Delete this tournament and all related data permanently.</p>
                {!showDeleteConfirm ? (
                  <Button variant="destructive" size="sm" onClick={() => setShowDeleteConfirm(true)} className="mt-3 gap-1"><Trash2 className="h-4 w-4" /> Delete Tournament</Button>
                ) : (
                  <div className="mt-3 flex gap-2">
                    <Button variant="destructive" size="sm" onClick={deleteTournament}>Yes, Delete Everything</Button>
                    <Button variant="outline" size="sm" onClick={() => setShowDeleteConfirm(false)}>Cancel</Button>
                  </div>
                )}
              </div>
            </div>
          </TabsContent>
        </Tabs>

        {/* Approval Confirmation Popup */}
        {approvalTarget && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/40 p-4" onClick={() => setApprovalTarget(null)}>
            <div className="w-full max-w-md rounded-xl border border-border bg-card p-6 shadow-lg" onClick={e => e.stopPropagation()}>
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-heading text-lg font-bold text-foreground flex items-center gap-2">
                  <Shield className="h-5 w-5 text-primary" />
                  Confirm {approvalAction === "approved" ? "Approval" : "Rejection"}
                </h3>
                <button onClick={() => setApprovalTarget(null)} className="p-2 rounded-lg hover:bg-muted text-muted-foreground">
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="rounded-lg border border-border bg-muted/50 p-4 space-y-2 mb-4">
                <div className="flex items-center gap-2 mb-3">
                  {approvalTarget.type === "team" ? <Users className="h-5 w-5 text-primary" /> : <User className="h-5 w-5 text-primary" />}
                  <span className="font-heading font-bold text-foreground text-lg">{approvalTarget.name}</span>
                </div>
                {Object.entries(approvalTarget.details).map(([key, value]) => (
                  <div key={key} className="flex justify-between text-sm py-1.5 border-b border-border last:border-0">
                    <span className="text-muted-foreground">{key}</span>
                    <span className="font-medium text-foreground font-mono text-xs">{value}</span>
                  </div>
                ))}
              </div>

              {/* Verification guide */}
              <div className="rounded-lg border border-accent/30 bg-accent/5 p-3 mb-5">
                <div className="flex items-start gap-2">
                  <AlertTriangle className="h-4 w-4 text-accent mt-0.5 shrink-0" />
                  <div className="text-xs text-muted-foreground">
                    <strong className="text-foreground">Verification Tip:</strong> Before approving, verify this {approvalTarget.type === "team" ? "team" : "player"} offline by contacting them directly. 
                    Ask them to confirm their <strong className="text-foreground font-mono">{approvalTarget.type === "team" ? "Team Code" : "Player ID"}: {approvalTarget.code}</strong> to prevent fake registrations.
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-3">
                <Button variant="outline" onClick={() => setApprovalTarget(null)}>Cancel</Button>
                <Button
                  variant={approvalAction === "approved" ? "default" : "destructive"}
                  onClick={confirmApproval}
                  className={approvalAction === "approved" ? "gradient-primary border-0 text-primary-foreground" : ""}
                >
                  {approvalAction === "approved" ? "✓ Confirm Approval" : "✗ Confirm Rejection"}
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* Info Popup */}
        {infoTarget && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/40 p-4" onClick={() => setInfoTarget(null)}>
            <div className="w-full max-w-md rounded-xl border border-border bg-card p-6 shadow-lg" onClick={e => e.stopPropagation()}>
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-heading text-lg font-bold text-foreground flex items-center gap-2">
                  {infoTarget.type === "team" ? <Users className="h-5 w-5 text-primary" /> : <User className="h-5 w-5 text-primary" />}
                  {infoTarget.name}
                </h3>
                <button onClick={() => setInfoTarget(null)} className="p-2 rounded-lg hover:bg-muted text-muted-foreground"><X className="h-5 w-5" /></button>
              </div>
              <div className="rounded-lg border border-border bg-muted/50 p-4 space-y-0">
                {Object.entries(infoTarget.details).map(([key, value]) => (
                  <div key={key} className="flex justify-between text-sm py-2 border-b border-border last:border-0">
                    <span className="text-muted-foreground">{key}</span>
                    <span className="font-medium text-foreground text-right max-w-[60%] break-words">{value}</span>
                  </div>
                ))}
              </div>
              <div className="flex justify-end mt-4">
                <Button variant="outline" onClick={() => setInfoTarget(null)}>Close</Button>
              </div>
            </div>
          </div>
        )}

        {/* Remove Confirmation Popup */}
        {removeTarget && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/40 p-4" onClick={() => setRemoveTarget(null)}>
            <div className="w-full max-w-md rounded-xl border border-border bg-card p-6 shadow-lg" onClick={e => e.stopPropagation()}>
              <div className="flex items-center gap-2 mb-4">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-destructive/10">
                  <UserMinus className="h-5 w-5 text-destructive" />
                </div>
                <h3 className="font-heading text-lg font-bold text-foreground">Remove {removeTarget.type === "team" ? "Team" : "Player"}</h3>
              </div>
              <p className="text-sm text-muted-foreground">
                Are you sure you want to remove <strong className="text-foreground">{removeTarget.name}</strong> from this tournament? This action cannot be undone.
              </p>
              {removeTarget.type === "team" && (
                <p className="text-xs text-muted-foreground mt-2">All auction bids by this team will be deleted and any players sold to this team will be marked as unsold.</p>
              )}
              <div className="rounded-lg border border-accent/30 bg-accent/5 p-3 mt-4">
                <div className="flex items-start gap-2">
                  <AlertTriangle className="h-4 w-4 text-accent mt-0.5 shrink-0" />
                  <p className="text-xs text-muted-foreground">
                    <strong className="text-foreground">Note:</strong> Inform the {removeTarget.type === "team" ? "team owner" : "player"} about this removal to avoid confusion.
                  </p>
                </div>
              </div>
              <div className="flex justify-end gap-3 mt-5">
                <Button variant="outline" onClick={() => setRemoveTarget(null)}>Cancel</Button>
                <Button variant="destructive" onClick={confirmRemove}>Remove</Button>
              </div>
            </div>
          </div>
        )}
      </motion.div>
    </DashboardLayout>
  );
}
