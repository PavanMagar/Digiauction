import { useEffect, useState } from "react";
import { useNavigate, Link, useLocation } from "react-router-dom";
import { Gavel, LogOut, LayoutDashboard, Trophy, Users, User, Menu, X, Settings } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface DashboardLayoutProps {
  role: "organizer" | "team_owner" | "player";
  children: React.ReactNode;
}

const roleConfig = {
  organizer: {
    label: "Organizer",
    icon: Trophy,
    navItems: [
      { label: "Dashboard", path: "/dashboard/organizer", icon: LayoutDashboard },
      { label: "My Tournaments", path: "/dashboard/organizer/tournaments", icon: Trophy },
      { label: "Profile Settings", path: "/dashboard/profile", icon: Settings },
    ],
  },
  team_owner: {
    label: "Team Owner",
    icon: Users,
    navItems: [
      { label: "Dashboard", path: "/dashboard/team-owner", icon: LayoutDashboard },
      { label: "My Teams", path: "/dashboard/team-owner/teams", icon: Users },
      { label: "Profile Settings", path: "/dashboard/profile", icon: Settings },
    ],
  },
  player: {
    label: "Player",
    icon: User,
    navItems: [
      { label: "Dashboard", path: "/dashboard/player", icon: LayoutDashboard },
      { label: "Tournaments", path: "/dashboard/player/tournaments", icon: Trophy },
      { label: "Profile Settings", path: "/dashboard/profile", icon: Settings },
    ],
  },
};

export default function DashboardLayout({ role, children }: DashboardLayoutProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const [user, setUser] = useState<any>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const config = roleConfig[role];

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!session) navigate("/signin");
      else setUser(session.user);
    });
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!session) navigate("/signin");
      else setUser(session.user);
    });
    return () => subscription.unsubscribe();
  }, [navigate]);

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    toast.success("Signed out");
    navigate("/");
  };

  if (!user) return (
    <div className="flex min-h-screen items-center justify-center bg-background">
      <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
    </div>
  );

  return (
    <div className="flex min-h-screen bg-background">
      {/* Sidebar */}
      <aside className="hidden w-60 shrink-0 border-r border-border bg-card lg:flex lg:flex-col">
        <div className="flex items-center gap-2.5 border-b border-border px-5 py-4">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg gradient-primary">
            <Gavel className="h-4 w-4 text-primary-foreground" />
          </div>
          <span className="font-heading text-lg font-bold">Digi<span className="gradient-text">auction</span></span>
        </div>
        <div className="px-4 py-3">
          <div className="flex items-center gap-2 rounded-lg bg-muted px-3 py-2">
            <config.icon className="h-4 w-4 text-primary" />
            <span className="text-sm font-medium text-foreground">{config.label}</span>
          </div>
        </div>
        <nav className="flex-1 space-y-0.5 px-3 py-1">
          {config.navItems.map((item) => {
            const isActive = location.pathname === item.path;
            return (
              <Link
                key={item.path}
                to={item.path}
                className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                  isActive ? "bg-primary/10 text-primary" : "text-muted-foreground hover:bg-muted hover:text-foreground"
                }`}
              >
                <item.icon className="h-4 w-4" />
                {item.label}
              </Link>
            );
          })}
        </nav>
        <div className="border-t border-border p-4">
          <div className="mb-3 truncate px-2 text-sm text-muted-foreground">{user.email}</div>
          <Button variant="ghost" onClick={handleSignOut} className="w-full justify-start gap-2 text-muted-foreground hover:text-destructive">
            <LogOut className="h-4 w-4" /> Sign Out
          </Button>
        </div>
      </aside>

      {/* Main */}
      <div className="flex flex-1 flex-col">
        <header className="flex items-center justify-between border-b border-border bg-card px-4 py-3 lg:hidden">
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg gradient-primary">
              <Gavel className="h-3.5 w-3.5 text-primary-foreground" />
            </div>
            <span className="font-heading font-bold">Digiauction</span>
          </div>
          <button onClick={() => setMobileOpen(!mobileOpen)} className="p-2 text-foreground rounded-lg hover:bg-muted">
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </header>

        {mobileOpen && (
          <div className="border-b border-border bg-card p-4 lg:hidden">
            <nav className="space-y-1">
              {config.navItems.map((item) => {
                const isActive = location.pathname === item.path;
                return (
                  <Link key={item.path} to={item.path} onClick={() => setMobileOpen(false)}
                    className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                      isActive ? "bg-primary/10 text-primary" : "text-muted-foreground hover:bg-muted"
                    }`}>
                    <item.icon className="h-4 w-4" />
                    {item.label}
                  </Link>
                );
              })}
            </nav>
            <Button variant="ghost" onClick={handleSignOut} className="mt-2 w-full justify-start gap-2 text-muted-foreground">
              <LogOut className="h-4 w-4" /> Sign Out
            </Button>
          </div>
        )}

        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}
