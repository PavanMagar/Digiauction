import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { Plus, Users, Trophy, ChevronRight, X, RefreshCw, MapPin, Calendar, Wallet, Shield } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import DashboardLayout from "@/components/layout/DashboardLayout";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import type { Team, Tournament } from "@/hooks/useAuth";

export default function TeamOwnerDashboard() {
  const [teams, setTeams] = useState<(Team & { tournament?: Tournament })[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showCreate, setShowCreate] = useState(false);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({ name: "", description: "", sportsType: "", tournamentCode: "" });
  const [lookupTournament, setLookupTournament] = useState<Tournament | null>(null);
  const [lookingUp, setLookingUp] = useState(false);

  const fetchTeams = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const { data } = await supabase.from("teams").select("*").eq("owner_id", user.id).order("created_at", { ascending: false });
    if (data) {
      const tournamentIds = [...new Set(data.map(t => t.tournament_id))];
      const { data: tournaments } = await supabase.from("tournaments").select("*").in("id", tournamentIds);
      setTeams(data.map(t => ({ ...t, tournament: tournaments?.find(tr => tr.id === t.tournament_id) })));
    }
    setLoading(false);
    setRefreshing(false);
  };

  useEffect(() => { fetchTeams(); }, []);

  const handleRefresh = () => { setRefreshing(true); fetchTeams(); };

  const handleLookupCode = async () => {
    if (!form.tournamentCode.trim()) return;
    setLookingUp(true);
    try {
      const { data: tournament } = await supabase.from("tournaments").select("*").eq("unique_code", form.tournamentCode.toUpperCase()).single();
      if (!tournament) throw new Error("Invalid tournament code");
      setLookupTournament(tournament);
    } catch (err: any) {
      toast.error(err.message);
      setLookupTournament(null);
    } finally {
      setLookingUp(false);
    }
  };

  const handleCreateTeam = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!lookupTournament) { toast.error("Please verify tournament code first"); return; }
    setCreating(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");
      const existingTeams = teams.filter(t => t.sports_type.toLowerCase() === form.sportsType.toLowerCase());
      const activeTeam = existingTeams.find(t => t.tournament?.status !== "completed");
      if (activeTeam) throw new Error(`You already have an active ${form.sportsType} team`);
      const sameTeamSameTournament = teams.find(t => t.tournament_id === lookupTournament.id);
      if (sameTeamSameTournament) throw new Error("You already have a team in this tournament");

      const { error } = await supabase.from("teams").insert({
        owner_id: user.id, tournament_id: lookupTournament.id, name: form.name,
        description: form.description, sports_type: form.sportsType.toLowerCase(),
      });
      if (error) throw error;
      toast.success("Team created! Waiting for organizer approval.");
      setShowCreate(false);
      setForm({ name: "", description: "", sportsType: "", tournamentCode: "" });
      setLookupTournament(null);
      fetchTeams();
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setCreating(false);
    }
  };

  return (
    <DashboardLayout role="team_owner">
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="font-heading text-xl sm:text-2xl font-bold text-foreground">Team Owner Dashboard</h1>
            <p className="text-xs sm:text-sm text-muted-foreground">Manage your teams and tournament participation</p>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="icon" onClick={handleRefresh} disabled={refreshing} className="h-10 w-10">
              <RefreshCw className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`} />
            </Button>
            <Button onClick={() => setShowCreate(true)} size="sm" className="gradient-primary border-0 text-primary-foreground gap-1.5 hover:opacity-90 text-xs sm:text-sm">
              <Plus className="h-3.5 w-3.5 sm:h-4 sm:w-4" /> Create Team
            </Button>
          </div>
        </div>

        <div className="mt-8 grid gap-4 sm:grid-cols-2">
          <div className="rounded-xl border border-border bg-card p-5 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg gradient-primary">
                <Users className="h-5 w-5 text-primary-foreground" />
              </div>
              <div>
                <div className="font-heading text-2xl font-bold text-foreground">{teams.length}</div>
                <div className="text-sm text-muted-foreground">My Teams</div>
              </div>
            </div>
          </div>
          <div className="rounded-xl border border-border bg-card p-5 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg gradient-primary">
                <Trophy className="h-5 w-5 text-primary-foreground" />
              </div>
              <div>
                <div className="font-heading text-2xl font-bold text-foreground">{teams.filter(t => t.status === "approved").length}</div>
                <div className="text-sm text-muted-foreground">Approved Teams</div>
              </div>
            </div>
          </div>
        </div>

        {loading ? (
          <div className="mt-12 flex justify-center">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
          </div>
        ) : teams.length === 0 ? (
          <div className="mt-12 flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-border py-16">
            <Users className="h-12 w-12 text-muted-foreground/50" />
            <h3 className="mt-4 font-heading text-lg font-semibold text-foreground">No Teams Yet</h3>
            <p className="mt-1 text-sm text-muted-foreground">Create a team and join a tournament to start bidding</p>
            <Button onClick={() => setShowCreate(true)} variant="outline" className="mt-4 gap-2">
              <Plus className="h-4 w-4" /> Create Team
            </Button>
          </div>
        ) : (
          <div className="mt-8">
            <h2 className="font-heading text-lg font-semibold text-foreground mb-4">My Teams</h2>
            <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
              {teams.map(t => (
                <Link key={t.id} to={`/dashboard/team-owner/team/${t.id}`}
                  className="group rounded-xl border border-border bg-card p-4 sm:p-5 shadow-sm transition-all hover:shadow-md hover:border-primary/30 cursor-pointer flex flex-col min-h-[160px] sm:min-h-[200px]">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
                      <Users className="h-5 w-5 text-primary" />
                    </div>
                    <Badge variant={t.status === "approved" ? "default" : t.status === "rejected" ? "destructive" : "secondary"}>
                      {t.status}
                    </Badge>
                  </div>
                  <div className="flex-1">
                    <div className="font-heading font-semibold text-foreground flex items-center gap-2">
                      {t.name}
                      {t.tournament?.status === "auction_live" && (
                        <span className="inline-flex items-center gap-1 text-xs text-destructive font-semibold">
                          <span className="relative flex h-2 w-2">
                            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-destructive opacity-75" />
                            <span className="relative inline-flex h-2 w-2 rounded-full bg-destructive" />
                          </span>
                          LIVE
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-muted-foreground mt-1">{t.tournament?.name || "—"}</p>
                  </div>
                  <div className="mt-auto pt-3 border-t border-border flex items-center justify-between text-xs text-muted-foreground">
                    <span>{t.sports_type}</span>
                    <span className="font-mono">{t.unique_code}</span>
                  </div>
                  <div className="mt-2 flex items-center justify-end">
                    <ChevronRight className="h-3.5 w-3.5 text-muted-foreground group-hover:text-primary transition-colors" />
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}
      </motion.div>

      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/40 p-4" onClick={() => { setShowCreate(false); setLookupTournament(null); }}>
          <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-xl border border-border bg-card p-6 shadow-sm" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-6">
              <h2 className="font-heading text-xl font-bold text-foreground">Create Team</h2>
              <button onClick={() => { setShowCreate(false); setLookupTournament(null); }} className="rounded-lg p-2 text-muted-foreground hover:bg-muted"><X className="h-5 w-5" /></button>
            </div>

            {/* Tournament Code Lookup */}
            <div className="mb-6">
              <Label>Tournament Code</Label>
              <div className="flex gap-2 mt-1">
                <Input value={form.tournamentCode} onChange={e => { setForm({...form, tournamentCode: e.target.value}); setLookupTournament(null); }} placeholder="Enter code from organizer" className="font-mono uppercase" />
                <Button type="button" variant="outline" onClick={handleLookupCode} disabled={lookingUp || !form.tournamentCode.trim()}>
                  {lookingUp ? "Checking..." : "Verify"}
                </Button>
              </div>
            </div>

            {/* Tournament Confirmation Card */}
            {lookupTournament && (
              <div className="mb-6 rounded-xl border border-primary/30 bg-primary/5 p-4 space-y-2">
                <div className="flex items-center gap-2">
                  <Shield className="h-4 w-4 text-primary" />
                  <span className="font-heading font-semibold text-foreground text-sm">Tournament Found</span>
                </div>
                <div className="text-lg font-heading font-bold text-foreground">{lookupTournament.name}</div>
                <div className="grid grid-cols-2 gap-2 text-sm text-muted-foreground">
                  <span className="flex items-center gap-1"><Trophy className="h-3.5 w-3.5" /> {lookupTournament.sports_type}</span>
                  <span className="flex items-center gap-1"><MapPin className="h-3.5 w-3.5" /> {lookupTournament.location || "TBD"}</span>
                  <span className="flex items-center gap-1"><Calendar className="h-3.5 w-3.5" /> {lookupTournament.start_date} — {lookupTournament.end_date}</span>
                  <span className="flex items-center gap-1"><Wallet className="h-3.5 w-3.5" /> Purse: ₹{(lookupTournament.team_purse / 100000).toFixed(1)}L</span>
                </div>
                <div className="text-xs text-muted-foreground pt-1 border-t border-border mt-2">
                  Max Teams: {lookupTournament.team_limit} • Squad Limit: {lookupTournament.squad_limit} • Player Age: {lookupTournament.player_min_age}–{lookupTournament.player_max_age}
                </div>
              </div>
            )}

            <form onSubmit={handleCreateTeam} className="space-y-4">
              <div><Label>Team Name</Label><Input value={form.name} onChange={e => setForm({...form, name: e.target.value})} required placeholder="Chennai Super Kings" /></div>
              <div><Label>Description</Label><Input value={form.description} onChange={e => setForm({...form, description: e.target.value})} placeholder="Team motto or description" /></div>
              <div>
                <Label>Sport</Label>
                <select value={form.sportsType} onChange={e => setForm({...form, sportsType: e.target.value})} required
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring">
                  <option value="">Select sport</option>
                  {["Cricket","Football","Basketball","Kabaddi","Volleyball","Hockey","Badminton"].map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <Button type="button" variant="outline" onClick={() => { setShowCreate(false); setLookupTournament(null); }}>Cancel</Button>
                <Button type="submit" disabled={creating || !lookupTournament} className="gradient-primary border-0 text-primary-foreground hover:opacity-90">
                  {creating ? "Creating..." : "Create Team"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
