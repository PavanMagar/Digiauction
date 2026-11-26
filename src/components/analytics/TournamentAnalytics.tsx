import { useMemo } from "react";
import {
  BarChart, Bar, PieChart, Pie, Cell, LineChart, Line,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import {
  Users, User, TrendingUp, IndianRupee, Trophy, Target,
  BarChart3, PieChart as PieChartIcon, Activity, Wallet,
  CheckCircle, Clock, XCircle, Percent, Award, Zap,
} from "lucide-react";
import type { Tournament, Team, TournamentPlayer, Profile } from "@/hooks/useAuth";

interface TournamentAnalyticsProps {
  tournament: Tournament;
  teams: (Team & { owner_profile?: Profile })[];
  players: (TournamentPlayer & { player_profile?: Profile })[];
  bids: { bid_amount: number; team_id: string; player_id: string; created_at: string }[];
}

const CHART_COLORS = [
  "hsl(var(--primary))",
  "hsl(var(--accent))",
  "hsl(var(--secondary))",
  "hsl(var(--destructive))",
  "#f59e0b",
  "#06b6d4",
  "#8b5cf6",
  "#ec4899",
];

function StatCard({ icon: Icon, label, value, sub, color = "primary" }: {
  icon: any; label: string; value: string | number; sub?: string; color?: string;
}) {
  return (
    <div className="rounded-xl border border-border bg-card p-3 sm:p-4 shadow-sm">
      <div className="flex items-center gap-2 mb-2">
        <div className={`flex h-8 w-8 items-center justify-center rounded-lg bg-${color}/10`}>
          <Icon className={`h-4 w-4 text-${color}`} />
        </div>
        <span className="text-[10px] sm:text-xs text-muted-foreground font-medium">{label}</span>
      </div>
      <div className="font-heading text-lg sm:text-xl font-bold text-foreground">{value}</div>
      {sub && <div className="text-[10px] sm:text-xs text-muted-foreground mt-0.5">{sub}</div>}
    </div>
  );
}

export default function TournamentAnalytics({ tournament, teams, players, bids }: TournamentAnalyticsProps) {
  const stats = useMemo(() => {
    const approvedTeams = teams.filter(t => t.status === "approved");
    const pendingTeams = teams.filter(t => t.status === "pending");
    const rejectedTeams = teams.filter(t => t.status === "rejected");

    const approvedPlayers = players.filter(p => p.status === "approved");
    const pendingPlayers = players.filter(p => p.status === "pending");
    const rejectedPlayers = players.filter(p => p.status === "rejected");
    const soldPlayers = players.filter(p => p.auction_status === "sold");
    const unsoldPlayers = approvedPlayers.filter(p => p.auction_status !== "sold");

    const totalSoldValue = soldPlayers.reduce((s, p) => s + (p.sold_price || 0), 0);
    const totalBaseValue = soldPlayers.reduce((s, p) => s + (p.base_price || 100000), 0);
    const avgSoldPrice = soldPlayers.length > 0 ? totalSoldValue / soldPlayers.length : 0;
    const highestSoldPrice = soldPlayers.length > 0 ? Math.max(...soldPlayers.map(p => p.sold_price || 0)) : 0;
    const lowestSoldPrice = soldPlayers.length > 0 ? Math.min(...soldPlayers.map(p => p.sold_price || 0)) : 0;

    const totalPurse = approvedTeams.length * tournament.team_purse;
    const totalSpent = approvedTeams.reduce((s, t) => s + (tournament.team_purse - (t.remaining_purse || tournament.team_purse)), 0);
    const totalRemaining = totalPurse - totalSpent;

    const highestBidder = approvedTeams.reduce((max, t) => {
      const spent = tournament.team_purse - (t.remaining_purse || tournament.team_purse);
      return spent > (max?.spent || 0) ? { name: t.name, spent } : max;
    }, null as { name: string; spent: number } | null);

    const mvp = soldPlayers.length > 0
      ? soldPlayers.reduce((max, p) => (p.sold_price || 0) > (max.sold_price || 0) ? p : max)
      : null;

    // Team purse distribution
    const teamPurseData = approvedTeams.map(t => ({
      name: t.name.length > 12 ? t.name.substring(0, 12) + "…" : t.name,
      spent: (tournament.team_purse - (t.remaining_purse || tournament.team_purse)) / 100000,
      remaining: (t.remaining_purse || tournament.team_purse) / 100000,
    }));

    // Team squad sizes
    const teamSquadData = approvedTeams.map(t => {
      const count = soldPlayers.filter(p => p.sold_to_team_id === t.id).length;
      return { name: t.name.length > 12 ? t.name.substring(0, 12) + "…" : t.name, players: count };
    });

    // Player status distribution
    const playerStatusData = [
      { name: "Sold", value: soldPlayers.length, fill: CHART_COLORS[0] },
      { name: "Unsold", value: unsoldPlayers.length, fill: CHART_COLORS[3] },
      { name: "Pending", value: pendingPlayers.length, fill: CHART_COLORS[4] },
      { name: "Rejected", value: rejectedPlayers.length, fill: CHART_COLORS[1] },
    ].filter(d => d.value > 0);

    // Team status distribution
    const teamStatusData = [
      { name: "Approved", value: approvedTeams.length, fill: CHART_COLORS[0] },
      { name: "Pending", value: pendingTeams.length, fill: CHART_COLORS[4] },
      { name: "Rejected", value: rejectedTeams.length, fill: CHART_COLORS[3] },
    ].filter(d => d.value > 0);

    // Skill distribution
    const skillMap: Record<string, number> = {};
    approvedPlayers.forEach(p => {
      const skill = p.skill || p.player_profile?.skill || "Unknown";
      skillMap[skill] = (skillMap[skill] || 0) + 1;
    });
    const skillData = Object.entries(skillMap).map(([name, value]) => ({ name, value }));

    // Base price vs sold price per sold player
    const priceComparisonData = soldPlayers.slice(0, 20).map(p => ({
      name: p.player_profile?.full_name?.split(" ")[0] || "Player",
      base: (p.base_price || 100000) / 100000,
      sold: (p.sold_price || 0) / 100000,
    }));

    // Bid activity over time (group bids by minute)
    const bidTimeMap: Record<string, number> = {};
    bids.forEach(b => {
      const key = new Date(b.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
      bidTimeMap[key] = (bidTimeMap[key] || 0) + 1;
    });
    const bidActivityData = Object.entries(bidTimeMap).map(([time, count]) => ({ time, bids: count }));

    // Top 5 most expensive players
    const topPlayers = [...soldPlayers]
      .sort((a, b) => (b.sold_price || 0) - (a.sold_price || 0))
      .slice(0, 5)
      .map(p => ({
        name: p.player_profile?.full_name || "Unknown",
        price: (p.sold_price || 0) / 100000,
        team: approvedTeams.find(t => t.id === p.sold_to_team_id)?.name || "—",
      }));

    // Price inflation (how much above base price players sold for)
    const priceInflation = totalBaseValue > 0 ? ((totalSoldValue - totalBaseValue) / totalBaseValue) * 100 : 0;

    return {
      approvedTeams: approvedTeams.length, pendingTeams: pendingTeams.length, rejectedTeams: rejectedTeams.length,
      approvedPlayers: approvedPlayers.length, pendingPlayers: pendingPlayers.length, rejectedPlayers: rejectedPlayers.length,
      soldPlayers: soldPlayers.length, unsoldPlayers: unsoldPlayers.length,
      totalSoldValue, avgSoldPrice, highestSoldPrice, lowestSoldPrice,
      totalPurse, totalSpent, totalRemaining, priceInflation,
      highestBidder, mvp, totalBids: bids.length,
      teamPurseData, teamSquadData, playerStatusData, teamStatusData,
      skillData, priceComparisonData, bidActivityData, topPlayers,
      fillRate: tournament.player_limit > 0 ? (approvedPlayers.length / tournament.player_limit) * 100 : 0,
      teamFillRate: tournament.team_limit > 0 ? (approvedTeams.length / tournament.team_limit) * 100 : 0,
      auctionCompletionRate: approvedPlayers.length > 0 ? (soldPlayers.length / approvedPlayers.length) * 100 : 0,
    };
  }, [tournament, teams, players, bids]);

  const formatCurrency = (v: number) => `₹${(v / 100000).toFixed(1)}L`;

  return (
    <div className="space-y-6">
      {/* Key Metrics Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3">
        <StatCard icon={Users} label="Total Teams" value={`${stats.approvedTeams}/${tournament.team_limit}`} sub={`${stats.teamFillRate.toFixed(0)}% filled`} />
        <StatCard icon={User} label="Total Players" value={`${stats.approvedPlayers}/${tournament.player_limit}`} sub={`${stats.fillRate.toFixed(0)}% filled`} />
        <StatCard icon={CheckCircle} label="Players Sold" value={stats.soldPlayers} sub={`${stats.auctionCompletionRate.toFixed(0)}% of approved`} color="primary" />
        <StatCard icon={XCircle} label="Players Unsold" value={stats.unsoldPlayers} color="destructive" />
        <StatCard icon={Activity} label="Total Bids" value={stats.totalBids} />
        <StatCard icon={IndianRupee} label="Total Revenue" value={formatCurrency(stats.totalSoldValue)} sub="From sold players" />
        <StatCard icon={TrendingUp} label="Avg Sold Price" value={formatCurrency(stats.avgSoldPrice)} />
        <StatCard icon={Award} label="Highest Sale" value={formatCurrency(stats.highestSoldPrice)} sub={stats.mvp ? stats.mvp.player_profile?.full_name : "—"} />
        <StatCard icon={Zap} label="Lowest Sale" value={formatCurrency(stats.lowestSoldPrice)} />
        <StatCard icon={Percent} label="Price Inflation" value={`${stats.priceInflation.toFixed(1)}%`} sub="Above base prices" />
        <StatCard icon={Wallet} label="Total Purse" value={formatCurrency(stats.totalPurse)} sub={`${formatCurrency(stats.totalRemaining)} remaining`} />
        <StatCard icon={Target} label="Purse Utilized" value={`${stats.totalPurse > 0 ? ((stats.totalSpent / stats.totalPurse) * 100).toFixed(1) : 0}%`} sub={formatCurrency(stats.totalSpent)} />
        <StatCard icon={Clock} label="Pending Teams" value={stats.pendingTeams} />
        <StatCard icon={Clock} label="Pending Players" value={stats.pendingPlayers} />
        {stats.highestBidder && (
          <StatCard icon={Trophy} label="Top Spender" value={stats.highestBidder.name} sub={formatCurrency(stats.highestBidder.spent)} />
        )}
      </div>

      {/* Top 5 Most Expensive Players */}
      {stats.topPlayers.length > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm sm:text-base flex items-center gap-2"><Award className="h-4 w-4 text-primary" /> Top 5 Most Expensive Players</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {stats.topPlayers.map((p, i) => (
                <div key={i} className="flex items-center justify-between rounded-lg bg-muted/50 px-3 py-2">
                  <div className="flex items-center gap-3">
                    <span className="flex h-7 w-7 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary">#{i + 1}</span>
                    <div>
                      <div className="text-sm font-medium text-foreground">{p.name}</div>
                      <div className="text-[10px] text-muted-foreground">→ {p.team}</div>
                    </div>
                  </div>
                  <span className="font-heading font-bold text-sm text-foreground">₹{p.price.toFixed(1)}L</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Charts Row 1: Team Purse & Player Status */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {stats.teamPurseData.length > 0 && (
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm sm:text-base flex items-center gap-2"><BarChart3 className="h-4 w-4 text-primary" /> Team Purse Distribution</CardTitle>
              <CardDescription className="text-xs">Spent vs remaining purse (in Lakhs)</CardDescription>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={250}>
                <BarChart data={stats.teamPurseData} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis type="number" tick={{ fontSize: 10 }} />
                  <YAxis dataKey="name" type="category" width={80} tick={{ fontSize: 10 }} />
                  <Tooltip formatter={(v: number) => `₹${v.toFixed(1)}L`} contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8, fontSize: 12 }} />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Bar dataKey="spent" name="Spent" fill={CHART_COLORS[0]} radius={[0, 4, 4, 0]} />
                  <Bar dataKey="remaining" name="Remaining" fill={CHART_COLORS[5]} radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        )}

        {stats.playerStatusData.length > 0 && (
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm sm:text-base flex items-center gap-2"><PieChartIcon className="h-4 w-4 text-primary" /> Player Status Breakdown</CardTitle>
            </CardHeader>
            <CardContent className="flex items-center justify-center">
              <ResponsiveContainer width="100%" height={250}>
                <PieChart>
                  <Pie data={stats.playerStatusData} cx="50%" cy="50%" innerRadius={50} outerRadius={90} dataKey="value" label={({ name, value }) => `${name}: ${value}`} labelLine={false}>
                    {stats.playerStatusData.map((entry, i) => (
                      <Cell key={i} fill={entry.fill} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8, fontSize: 12 }} />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                </PieChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Charts Row 2: Squad Size & Team Status */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {stats.teamSquadData.length > 0 && (
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm sm:text-base flex items-center gap-2"><Users className="h-4 w-4 text-primary" /> Squad Sizes by Team</CardTitle>
              <CardDescription className="text-xs">Players acquired per team (limit: {tournament.squad_limit})</CardDescription>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={250}>
                <BarChart data={stats.teamSquadData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                  <YAxis tick={{ fontSize: 10 }} />
                  <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8, fontSize: 12 }} />
                  <Bar dataKey="players" name="Players" fill={CHART_COLORS[2]} radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        )}

        {stats.teamStatusData.length > 0 && (
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm sm:text-base flex items-center gap-2"><PieChartIcon className="h-4 w-4 text-primary" /> Team Status Distribution</CardTitle>
            </CardHeader>
            <CardContent className="flex items-center justify-center">
              <ResponsiveContainer width="100%" height={250}>
                <PieChart>
                  <Pie data={stats.teamStatusData} cx="50%" cy="50%" innerRadius={50} outerRadius={90} dataKey="value" label={({ name, value }) => `${name}: ${value}`} labelLine={false}>
                    {stats.teamStatusData.map((entry, i) => (
                      <Cell key={i} fill={entry.fill} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8, fontSize: 12 }} />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                </PieChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Charts Row 3: Price Comparison & Bid Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {stats.priceComparisonData.length > 0 && (
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm sm:text-base flex items-center gap-2"><TrendingUp className="h-4 w-4 text-primary" /> Base vs Sold Price</CardTitle>
              <CardDescription className="text-xs">Price comparison for sold players (in Lakhs)</CardDescription>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={250}>
                <BarChart data={stats.priceComparisonData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                  <YAxis tick={{ fontSize: 10 }} />
                  <Tooltip formatter={(v: number) => `₹${v.toFixed(1)}L`} contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8, fontSize: 12 }} />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Bar dataKey="base" name="Base Price" fill={CHART_COLORS[4]} radius={[4, 4, 0, 0]} />
                  <Bar dataKey="sold" name="Sold Price" fill={CHART_COLORS[0]} radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        )}

        {stats.bidActivityData.length > 0 && (
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm sm:text-base flex items-center gap-2"><Activity className="h-4 w-4 text-primary" /> Bid Activity Timeline</CardTitle>
              <CardDescription className="text-xs">Number of bids placed over time</CardDescription>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={250}>
                <LineChart data={stats.bidActivityData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="time" tick={{ fontSize: 10 }} />
                  <YAxis tick={{ fontSize: 10 }} />
                  <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8, fontSize: 12 }} />
                  <Line type="monotone" dataKey="bids" name="Bids" stroke={CHART_COLORS[0]} strokeWidth={2} dot={{ r: 3 }} />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Skill Distribution */}
      {stats.skillData.length > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm sm:text-base flex items-center gap-2"><Target className="h-4 w-4 text-primary" /> Player Skill Distribution</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={stats.skillData}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 10 }} />
                <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8, fontSize: 12 }} />
                <Bar dataKey="value" name="Players" fill={CHART_COLORS[6]} radius={[4, 4, 0, 0]}>
                  {stats.skillData.map((_, i) => (
                    <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}

      {/* Empty State */}
      {stats.approvedTeams === 0 && stats.approvedPlayers === 0 && (
        <div className="rounded-xl border-2 border-dashed border-border py-16 text-center text-muted-foreground">
          <BarChart3 className="h-12 w-12 mx-auto mb-3 opacity-30" />
          <p className="text-sm font-medium">No data yet</p>
          <p className="text-xs mt-1">Analytics will populate once teams and players join this tournament.</p>
        </div>
      )}
    </div>
  );
}
