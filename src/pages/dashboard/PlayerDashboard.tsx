import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { Trophy, Search, Calendar, ChevronRight, X, RefreshCw, MapPin, Wallet, Shield, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import DashboardLayout from "@/components/layout/DashboardLayout";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import type { Tournament, TournamentPlayer, Profile } from "@/hooks/useAuth";

export default function PlayerDashboard() {
  const [myTournaments, setMyTournaments] = useState<(TournamentPlayer & { tournament?: Tournament })[]>([]);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [code, setCode] = useState("");
  const [joining, setJoining] = useState(false);
  const [showJoinForm, setShowJoinForm] = useState(false);
  const [joinTournament_, setJoinTournament_] = useState<Tournament | null>(null);
  const [joinFields, setJoinFields] = useState<Record<string, string>>({});

  const fetchData = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const [regRes, profRes] = await Promise.all([
      supabase.from("tournament_players").select("*").eq("player_id", user.id).order("created_at", { ascending: false }),
      supabase.from("profiles").select("*").eq("user_id", user.id).single(),
    ]);
    setProfile(profRes.data);
    if (regRes.data) {
      const tournamentIds = regRes.data.map(r => r.tournament_id);
      const { data: tournaments } = await supabase.from("tournaments").select("*").in("id", tournamentIds);
      setMyTournaments(regRes.data.map(r => ({ ...r, tournament: tournaments?.find(t => t.id === r.tournament_id) })));
    }
    setLoading(false);
    setRefreshing(false);
  };

  useEffect(() => { fetchData(); }, []);

  const handleRefresh = () => { setRefreshing(true); fetchData(); };

  const lookupTournament = async () => {
    if (!code.trim()) return;
    setJoining(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      const activeTournament = myTournaments.find(t =>
        t.status !== "rejected" && t.tournament && !["completed", "auction_complete"].includes(t.tournament.status)
      );
      if (activeTournament) throw new Error("You're already participating in an active tournament. Complete it first.");

      const { data: tournament } = await supabase.from("tournaments").select("*").eq("unique_code", code.toUpperCase()).single();
      if (!tournament) throw new Error("Invalid tournament code");

      const existing = myTournaments.find(t => t.tournament_id === tournament.id);
      if (existing) throw new Error("You're already registered in this tournament");

      setJoinTournament_(tournament);
      const fields: Record<string, string> = {};
      const requiredFields: string[] = (tournament as any).required_player_fields || ["name", "age", "skill", "experience", "base_price"];
      requiredFields.forEach(f => {
        if (f === "name") fields[f] = profile?.full_name || "";
        else if (f === "age") fields[f] = profile?.age?.toString() || "";
        else if (f === "experience") fields[f] = profile?.experience || "";
        else if (f === "base_price") fields[f] = "100000";
        else fields[f] = "";
      });
      setJoinFields(fields);
      setShowJoinForm(true);
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setJoining(false);
    }
  };

  const submitJoin = async () => {
    if (!joinTournament_) return;
    setJoining(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      const { error } = await supabase.from("tournament_players").insert({
        tournament_id: joinTournament_.id,
        player_id: user.id,
        base_price: parseInt(joinFields.base_price) || 100000,
        skill: joinFields.skill || null,
      });
      if (error) throw error;
      toast.success("Registration request sent! Waiting for organizer approval.");
      setShowJoinForm(false);
      setCode("");
      setJoinTournament_(null);
      fetchData();
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setJoining(false);
    }
  };

  const fieldLabels: Record<string, string> = {
    name: "Full Name", age: "Age", skill: "Skill / Position", experience: "Experience",
    base_price: "Base Bid Price (₹)", profile_picture: "Profile Picture URL",
    jersey_number: "Preferred Jersey Number", batting_style: "Batting Style",
    bowling_style: "Bowling Style", phone: "Phone Number",
  };

  return (
    <DashboardLayout role="player">
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="font-heading text-xl sm:text-2xl font-bold text-foreground">Player Dashboard</h1>
            <p className="text-xs sm:text-sm text-muted-foreground">Find tournaments and track your auction status</p>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="icon" onClick={handleRefresh} disabled={refreshing} className="h-10 w-10">
              <RefreshCw className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`} />
            </Button>
            <Link to="/dashboard/profile">
              <Button variant="outline" size="sm">Edit Profile</Button>
            </Link>
          </div>
        </div>

        <div className="mt-8 grid gap-4 sm:grid-cols-2">
          <div className="rounded-xl border border-border bg-card p-5 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg gradient-primary">
                <Trophy className="h-5 w-5 text-primary-foreground" />
              </div>
              <div>
                <div className="font-heading text-2xl font-bold text-foreground">{myTournaments.filter(t => t.status === "approved").length}</div>
                <div className="text-sm text-muted-foreground">Tournaments Joined</div>
              </div>
            </div>
          </div>
          <div className="rounded-xl border border-border bg-card p-5 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg gradient-primary">
                <Calendar className="h-5 w-5 text-primary-foreground" />
              </div>
              <div>
                <div className="font-heading text-2xl font-bold text-foreground">{myTournaments.filter(t => t.status === "pending").length}</div>
                <div className="text-sm text-muted-foreground">Pending Requests</div>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-4 sm:mt-6 rounded-xl border border-border bg-card p-4 sm:p-6 shadow-sm">
          <h2 className="font-heading text-base sm:text-lg font-semibold text-foreground">Join a Tournament</h2>
          <p className="mt-1 text-xs sm:text-sm text-muted-foreground">Enter the unique tournament code shared by the organizer</p>
          <div className="mt-3 sm:mt-4 flex flex-col sm:flex-row gap-2 sm:gap-3">
            <Input value={code} onChange={e => setCode(e.target.value)} placeholder="Enter tournament code" className="sm:max-w-sm font-mono uppercase text-sm" />
            <Button onClick={lookupTournament} disabled={joining} size="sm" className="gradient-primary border-0 text-primary-foreground gap-1.5 hover:opacity-90 text-xs sm:text-sm w-full sm:w-auto">
              <Search className="h-3.5 w-3.5 sm:h-4 sm:w-4" /> {joining ? "Looking up..." : "Join"}
            </Button>
          </div>
        </div>

        {/* Join Tournament Modal with full details */}
        {showJoinForm && joinTournament_ && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/40 p-4" onClick={() => setShowJoinForm(false)}>
            <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-xl border border-border bg-card p-6 shadow-sm" onClick={e => e.stopPropagation()}>
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-heading text-lg font-bold text-foreground">Join Tournament</h2>
                <button onClick={() => setShowJoinForm(false)} className="p-2 rounded-lg hover:bg-muted text-muted-foreground"><X className="h-5 w-5" /></button>
              </div>

              {/* Tournament Details Confirmation */}
              <div className="mb-5 rounded-xl border border-primary/30 bg-primary/5 p-4 space-y-2">
                <div className="flex items-center gap-2">
                  <Shield className="h-4 w-4 text-primary" />
                  <span className="font-heading font-semibold text-foreground text-sm">Tournament Details</span>
                </div>
                <div className="text-lg font-heading font-bold text-foreground">{joinTournament_.name}</div>
                <div className="grid grid-cols-2 gap-2 text-sm text-muted-foreground">
                  <span className="flex items-center gap-1"><Trophy className="h-3.5 w-3.5" /> {joinTournament_.sports_type}</span>
                  <span className="flex items-center gap-1"><MapPin className="h-3.5 w-3.5" /> {joinTournament_.location || "TBD"}</span>
                  <span className="flex items-center gap-1"><Calendar className="h-3.5 w-3.5" /> {joinTournament_.start_date} — {joinTournament_.end_date}</span>
                  <span className="flex items-center gap-1"><Users className="h-3.5 w-3.5" /> {joinTournament_.team_limit} teams</span>
                </div>
                <div className="text-xs text-muted-foreground pt-1 border-t border-border mt-2">
                  Purse: ₹{(joinTournament_.team_purse / 100000).toFixed(1)}L • Squad: {joinTournament_.squad_limit} • Age: {joinTournament_.player_min_age}–{joinTournament_.player_max_age}
                </div>
              </div>

              <p className="text-sm font-medium text-foreground mb-3">Fill in the required information:</p>
              <div className="space-y-3">
                {Object.keys(joinFields).map(key => (
                  <div key={key}>
                    <Label>{fieldLabels[key] || key}</Label>
                    <Input
                      value={joinFields[key]}
                      onChange={e => setJoinFields({ ...joinFields, [key]: e.target.value })}
                      placeholder={fieldLabels[key]}
                      type={["age", "base_price", "jersey_number"].includes(key) ? "number" : "text"}
                    />
                  </div>
                ))}
              </div>
              <div className="flex justify-end gap-3 mt-5">
                <Button variant="outline" onClick={() => setShowJoinForm(false)}>Cancel</Button>
                <Button onClick={submitJoin} disabled={joining} className="gradient-primary border-0 text-primary-foreground hover:opacity-90">
                  {joining ? "Submitting..." : "Submit Registration"}
                </Button>
              </div>
            </div>
          </div>
        )}

        <div className="mt-8">
          <h2 className="font-heading text-lg font-semibold text-foreground">My Tournaments</h2>
          {loading ? (
            <div className="mt-4 flex justify-center">
              <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
            </div>
          ) : myTournaments.length === 0 ? (
            <div className="mt-4 flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-border py-12">
              <Trophy className="h-10 w-10 text-muted-foreground/50" />
              <p className="mt-3 text-sm text-muted-foreground">You haven't joined any tournaments yet</p>
            </div>
          ) : (
            <div className="mt-4 grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
              {myTournaments.map(tp => (
                <Link key={tp.id} to={`/dashboard/player/tournament/${tp.tournament_id}`}
                  className="group rounded-xl border border-border bg-card p-4 sm:p-5 shadow-sm transition-all hover:shadow-md hover:border-primary/30 cursor-pointer flex flex-col min-h-[160px] sm:min-h-[200px]">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
                      <Trophy className="h-5 w-5 text-primary" />
                    </div>
                    <Badge variant={tp.status === "approved" ? "default" : tp.status === "rejected" ? "destructive" : "secondary"}>
                      {tp.status}
                    </Badge>
                  </div>
                  <div className="flex-1">
                    <div className="font-heading font-semibold text-foreground flex items-center gap-2">
                      {tp.tournament?.name || "Unknown"}
                      {tp.tournament?.status === "auction_live" && (
                        <span className="inline-flex items-center gap-1 text-xs text-destructive font-semibold">
                          <span className="relative flex h-2 w-2">
                            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-destructive opacity-75" />
                            <span className="relative inline-flex h-2 w-2 rounded-full bg-destructive" />
                          </span>
                          LIVE
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-muted-foreground mt-1">{tp.tournament?.sports_type} • {tp.tournament?.location}</p>
                  </div>
                  <div className="mt-auto pt-3 border-t border-border text-xs text-muted-foreground space-y-1">
                    {tp.auction_status === "sold" && (
                      <div className="text-primary font-semibold">Sold: ₹{(tp.sold_price || 0).toLocaleString()}</div>
                    )}
                    <div className="flex items-center justify-end">
                      <ChevronRight className="h-3.5 w-3.5 text-muted-foreground group-hover:text-primary transition-colors" />
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </motion.div>
    </DashboardLayout>
  );
}
