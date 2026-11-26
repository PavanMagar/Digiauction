import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { Plus, Trophy, Calendar, ChevronRight, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import DashboardLayout from "@/components/layout/DashboardLayout";
import CreateTournamentModal from "@/components/organizer/CreateTournamentModal";
import AuctionLiveIndicator from "@/components/auction/AuctionLiveIndicator";
import { supabase } from "@/integrations/supabase/client";
import type { Tournament } from "@/hooks/useAuth";

export default function OrganizerDashboard() {
  const [showCreate, setShowCreate] = useState(false);
  const [tournaments, setTournaments] = useState<Tournament[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchTournaments = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const { data } = await supabase.from("tournaments").select("*").eq("organizer_id", user.id).order("created_at", { ascending: false });
    setTournaments(data || []);
    setLoading(false);
    setRefreshing(false);
  };

  useEffect(() => { fetchTournaments(); }, []);

  const handleRefresh = () => { setRefreshing(true); fetchTournaments(); };

  const statusColors: Record<string, string> = {
    draft: "bg-muted text-muted-foreground",
    registration: "bg-accent/15 text-accent",
    auction_live: "bg-destructive/15 text-destructive",
    auction_complete: "bg-secondary/15 text-secondary",
    completed: "bg-primary/15 text-primary",
  };

  const activeTournaments = tournaments.filter(t => !["completed", "draft"].includes(t.status));
  const liveTournament = tournaments.find(t => t.status === "auction_live");

  return (
    <DashboardLayout role="organizer">
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="font-heading text-xl sm:text-2xl font-bold text-foreground">Organizer Dashboard</h1>
            <p className="text-xs sm:text-sm text-muted-foreground">Manage your tournaments and auctions</p>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="icon" onClick={handleRefresh} disabled={refreshing} className="h-10 w-10">
              <RefreshCw className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`} />
            </Button>
            <Button onClick={() => setShowCreate(true)} size="sm" className="gradient-primary border-0 text-primary-foreground gap-1.5 hover:opacity-90 text-xs sm:text-sm">
              <Plus className="h-3.5 w-3.5 sm:h-4 sm:w-4" /> Create Tournament
            </Button>
          </div>
        </div>

        {/* Auction Live Banner */}
        {liveTournament && (
          <Link to={`/dashboard/organizer/tournament/${liveTournament.id}`} className="block mt-4">
            <AuctionLiveIndicator tournamentName={liveTournament.name} />
          </Link>
        )}

        <div className="mt-8 grid gap-4 sm:grid-cols-2">
          <div className="rounded-xl border border-border bg-card p-5 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg gradient-primary">
                <Trophy className="h-5 w-5 text-primary-foreground" />
              </div>
              <div>
                <div className="font-heading text-2xl font-bold text-foreground">{tournaments.length}</div>
                <div className="text-sm text-muted-foreground">Total Tournaments</div>
              </div>
            </div>
          </div>
          <div className="rounded-xl border border-border bg-card p-5 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg gradient-primary">
                <Calendar className="h-5 w-5 text-primary-foreground" />
              </div>
              <div>
                <div className="font-heading text-2xl font-bold text-foreground">{activeTournaments.length}</div>
                <div className="text-sm text-muted-foreground">Active Tournaments</div>
              </div>
            </div>
          </div>
        </div>

        {loading ? (
          <div className="mt-12 flex justify-center">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
          </div>
        ) : tournaments.length === 0 ? (
          <div className="mt-12 flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-border py-16">
            <Trophy className="h-12 w-12 text-muted-foreground/50" />
            <h3 className="mt-4 font-heading text-lg font-semibold text-foreground">No Tournaments Yet</h3>
            <p className="mt-1 text-sm text-muted-foreground">Create your first tournament to get started</p>
            <Button onClick={() => setShowCreate(true)} variant="outline" className="mt-4 gap-2">
              <Plus className="h-4 w-4" /> Create Tournament
            </Button>
          </div>
        ) : (
          <div className="mt-8">
            <h2 className="font-heading text-lg font-semibold text-foreground mb-4">My Tournaments</h2>
            <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
              {tournaments.map(t => (
                <Link key={t.id} to={`/dashboard/organizer/tournament/${t.id}`}
                  className="group rounded-xl border border-border bg-card p-4 sm:p-5 shadow-sm transition-all hover:shadow-md hover:border-primary/30 cursor-pointer flex flex-col min-h-[160px] sm:min-h-[200px]">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
                      <Trophy className="h-5 w-5 text-primary" />
                    </div>
                    <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${statusColors[t.status]}`}>
                      {t.status.replace("_", " ")}
                    </span>
                  </div>
                  <div className="flex-1">
                    <div className="font-heading font-semibold text-foreground flex items-center gap-2">
                      {t.name}
                      {t.status === "auction_live" && (
                        <span className="relative flex h-2 w-2">
                          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-destructive opacity-75" />
                          <span className="relative inline-flex h-2 w-2 rounded-full bg-destructive" />
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-muted-foreground mt-1">{t.sports_type}</p>
                  </div>
                  <div className="mt-auto pt-3 border-t border-border flex items-center justify-between text-xs text-muted-foreground">
                    <span>{t.location || "—"}</span>
                    <span className="font-mono">{t.unique_code}</span>
                  </div>
                  <div className="mt-2 flex items-center justify-between text-xs text-muted-foreground">
                    <span>{t.start_date} — {t.end_date}</span>
                    <ChevronRight className="h-3.5 w-3.5 text-muted-foreground group-hover:text-primary transition-colors" />
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}
      </motion.div>

      {showCreate && <CreateTournamentModal open={showCreate} onClose={() => setShowCreate(false)} onCreated={fetchTournaments} />}
    </DashboardLayout>
  );
}
