import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Save, Trash2, AlertTriangle, Copy, IdCard } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import DashboardLayout from "@/components/layout/DashboardLayout";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import type { Profile } from "@/hooks/useAuth";

export default function ProfileSettings() {
  const navigate = useNavigate();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [form, setForm] = useState({
    full_name: "", org_name: "", sports: "", age: "",
  });

  useEffect(() => {
    (async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { navigate("/signin"); return; }
      const { data } = await supabase.from("profiles").select("*").eq("user_id", user.id).single();
      if (data) {
        setProfile(data);
        setForm({
          full_name: data.full_name || "", org_name: data.org_name || "",
          sports: data.sports?.join(", ") || "", age: data.age?.toString() || "",
        });
      }
      setLoading(false);
    })();
  }, [navigate]);

  const handleSave = async () => {
    if (!profile) return;
    setSaving(true);
    try {
      const updates: any = { full_name: form.full_name };
      if (profile.role === "organizer") updates.org_name = form.org_name;
      if (profile.role === "player") {
        updates.sports = form.sports.split(",").map(s => s.trim()).filter(Boolean);
        updates.age = parseInt(form.age) || null;
      }
      const { error } = await supabase.from("profiles").update(updates).eq("user_id", profile.user_id);
      if (error) throw error;
      toast.success("Profile updated!");
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteAccount = async () => {
    setDeleting(true);
    try {
      const { error } = await supabase.rpc("delete_user_account");
      if (error) throw error;
      await supabase.auth.signOut();
      toast.success("Account deleted successfully");
      navigate("/");
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setDeleting(false);
    }
  };

  const copyPlayerCode = () => {
    if (profile?.player_code) {
      navigator.clipboard.writeText(profile.player_code);
      toast.success("Player ID copied!");
    }
  };

  const role = profile?.role || "player";

  if (loading) return (
    <DashboardLayout role={role as any}>
      <div className="flex items-center justify-center py-20">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    </DashboardLayout>
  );

  return (
    <DashboardLayout role={role as any}>
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="max-w-2xl mx-auto">
        <h1 className="font-heading text-xl sm:text-2xl font-bold text-foreground">Profile Settings</h1>
        <p className="text-xs sm:text-sm text-muted-foreground mt-1">Manage your personal information</p>

        <div className="mt-8 space-y-6">
          {/* Player ID Card */}
          {role === "player" && profile?.player_code && (
            <div className="rounded-xl border border-primary/30 bg-primary/5 p-5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg gradient-primary">
                    <IdCard className="h-5 w-5 text-primary-foreground" />
                  </div>
                  <div>
                    <div className="text-xs text-muted-foreground font-medium uppercase tracking-wider">Your Player ID</div>
                    <div className="font-heading text-xl font-bold font-mono text-foreground">{profile.player_code}</div>
                  </div>
                </div>
                <Button variant="outline" size="sm" onClick={copyPlayerCode} className="gap-1.5">
                  <Copy className="h-3.5 w-3.5" /> Copy
                </Button>
              </div>
              <p className="mt-2 text-xs text-muted-foreground">
                This is your unique Player ID. Share it with tournament organizers for identity verification.
              </p>
            </div>
          )}

          <div className="rounded-xl border border-border bg-card p-6 space-y-4">
            <div><Label>Full Name</Label><Input value={form.full_name} onChange={e => setForm({ ...form, full_name: e.target.value })} /></div>
            <div><Label>Email</Label><Input value={profile?.email || ""} disabled className="opacity-60" /></div>
            <div><Label>Role</Label><Input value={role} disabled className="opacity-60 capitalize" /></div>

            {role === "organizer" && (
              <div><Label>Organization Name</Label><Input value={form.org_name} onChange={e => setForm({ ...form, org_name: e.target.value })} /></div>
            )}

            {role === "player" && (
              <>
                <div><Label>Sports (comma separated)</Label><Input value={form.sports} onChange={e => setForm({ ...form, sports: e.target.value })} placeholder="Cricket, Football" /></div>
                <div>
                  <Label>Age</Label><Input type="number" value={form.age} onChange={e => setForm({ ...form, age: e.target.value })} />
                </div>
                <p className="text-xs text-muted-foreground italic">
                  Skill, base price, experience and other tournament-specific details are filled when you join each tournament.
                </p>
              </>
            )}

            <Button onClick={handleSave} disabled={saving} className="gradient-primary border-0 text-primary-foreground gap-2 hover:opacity-90">
              <Save className="h-4 w-4" /> {saving ? "Saving..." : "Save Changes"}
            </Button>
          </div>

          <div className="rounded-xl border border-destructive/30 bg-destructive/5 p-6">
            <h3 className="font-heading text-lg font-semibold text-destructive flex items-center gap-2">
              <AlertTriangle className="h-5 w-5" /> Danger Zone
            </h3>
            <p className="mt-1 text-sm text-muted-foreground">
              Permanently delete your account and all associated data. This action cannot be undone.
            </p>
            {!showDeleteConfirm ? (
              <Button variant="destructive" onClick={() => setShowDeleteConfirm(true)} className="mt-4 gap-2">
                <Trash2 className="h-4 w-4" /> Delete Account
              </Button>
            ) : (
              <div className="mt-4 flex items-center gap-3">
                <Button variant="destructive" onClick={handleDeleteAccount} disabled={deleting}>
                  {deleting ? "Deleting..." : "Yes, Delete My Account"}
                </Button>
                <Button variant="outline" onClick={() => setShowDeleteConfirm(false)}>Cancel</Button>
              </div>
            )}
          </div>
        </div>
      </motion.div>
    </DashboardLayout>
  );
}
