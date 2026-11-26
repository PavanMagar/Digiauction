import { useState } from "react";
import { X, Calendar, Users, Trophy, UserCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";

interface CreateTournamentModalProps {
  open: boolean;
  onClose: () => void;
  onCreated: () => void;
}

const sportsOptions = ["Cricket", "Football", "Basketball", "Kabaddi", "Volleyball", "Hockey", "Badminton"];

const PLAYER_FIELD_OPTIONS = [
  { key: "name", label: "Full Name", always: true },
  { key: "age", label: "Age", always: false },
  { key: "skill", label: "Skill / Position", always: false },
  { key: "experience", label: "Experience", always: false },
  { key: "base_price", label: "Base Bid Price (₹)", always: false },
  { key: "profile_picture", label: "Profile Picture", always: false },
  { key: "jersey_number", label: "Preferred Jersey Number", always: false },
  { key: "batting_style", label: "Batting Style", always: false },
  { key: "bowling_style", label: "Bowling Style", always: false },
  { key: "phone", label: "Phone Number", always: false },
];

export default function CreateTournamentModal({ open, onClose, onCreated }: CreateTournamentModalProps) {
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState(1);
  const [form, setForm] = useState({
    name: "", startDate: "", endDate: "", location: "", sportsType: "",
    auctionDate: "", auctionTime: "", teamLimit: "8", teamPurse: "10000000",
    squadLimit: "15", playerLimit: "100", playerMinAge: "16", playerMaxAge: "45",
  });
  const [requiredFields, setRequiredFields] = useState<string[]>(["name", "age", "skill", "experience", "base_price"]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const toggleField = (key: string) => {
    const field = PLAYER_FIELD_OPTIONS.find(f => f.key === key);
    if (field?.always) return;
    setRequiredFields(prev =>
      prev.includes(key) ? prev.filter(f => f !== key) : [...prev, key]
    );
  };

  const canGoStep2 = form.name && form.startDate && form.endDate && form.sportsType;
  const canGoStep3 = form.teamLimit && form.teamPurse && form.squadLimit && form.playerLimit;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      const { data: existing } = await supabase
        .from("tournaments").select("id").eq("organizer_id", user.id)
        .in("status", ["draft", "registration", "auction_live"]).limit(1);

      if (existing && existing.length > 0) {
        toast.error("You already have an active tournament. Complete it before creating a new one.");
        setLoading(false);
        return;
      }

      const { error } = await supabase.from("tournaments").insert({
        organizer_id: user.id, name: form.name, sports_type: form.sportsType.toLowerCase(),
        location: form.location, start_date: form.startDate, end_date: form.endDate,
        auction_date: form.auctionDate || null, auction_time: form.auctionTime || null,
        team_limit: parseInt(form.teamLimit), team_purse: parseInt(form.teamPurse),
        squad_limit: parseInt(form.squadLimit), player_limit: parseInt(form.playerLimit),
        player_min_age: parseInt(form.playerMinAge) || null, player_max_age: parseInt(form.playerMaxAge) || null,
        status: "registration", required_player_fields: requiredFields,
      } as any);

      if (error) throw error;
      toast.success("Tournament created successfully!");
      onCreated();
      onClose();
    } catch (err: any) {
      toast.error(err.message || "Failed to create tournament");
    } finally {
      setLoading(false);
    }
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/40 p-4" onClick={onClose}>
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl border border-border bg-card p-6 shadow-sm" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-6">
          <h2 className="font-heading text-xl font-bold text-foreground">Create New Tournament</h2>
          <button onClick={onClose} className="rounded-lg p-2 text-muted-foreground hover:bg-muted transition-colors">
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Step indicators */}
        <div className="flex items-center gap-2 mb-6">
          {[1, 2, 3].map(s => (
            <div key={s} className="flex-1 flex flex-col items-center gap-1">
              <div className={`h-1.5 w-full rounded-full transition-colors ${s <= step ? "gradient-primary" : "bg-muted"}`} />
              <span className={`text-xs font-medium ${s <= step ? "text-primary" : "text-muted-foreground"}`}>
                {s === 1 ? "Tournament" : s === 2 ? "Team Rules" : "Player Fields"}
              </span>
            </div>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Step 1: Tournament Details */}
          {step === 1 && (
            <>
              <div>
                <h3 className="flex items-center gap-2 font-heading text-sm font-semibold text-foreground uppercase tracking-wide">
                  <Trophy className="h-4 w-4 text-primary" /> Tournament Details
                </h3>
                <div className="mt-3 grid gap-4 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <Label>Tournament Name</Label>
                    <Input name="name" value={form.name} onChange={handleChange} required placeholder="Premier League Season 5" />
                  </div>
                  <div><Label>Start Date</Label><Input name="startDate" type="date" value={form.startDate} onChange={handleChange} required /></div>
                  <div><Label>End Date</Label><Input name="endDate" type="date" value={form.endDate} onChange={handleChange} required /></div>
                  <div><Label>Location</Label><Input name="location" value={form.location} onChange={handleChange} required placeholder="Mumbai, India" /></div>
                  <div>
                    <Label>Sport</Label>
                    <select name="sportsType" value={form.sportsType} onChange={handleChange} required
                      className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus:outline-none focus:ring-2 focus:ring-ring">
                      <option value="">Select sport</option>
                      {sportsOptions.map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                </div>
              </div>

              <div>
                <h3 className="flex items-center gap-2 font-heading text-sm font-semibold text-foreground uppercase tracking-wide">
                  <Calendar className="h-4 w-4 text-primary" /> Auction Schedule
                </h3>
                <div className="mt-3 grid gap-4 sm:grid-cols-2">
                  <div><Label>Auction Date</Label><Input name="auctionDate" type="date" value={form.auctionDate} onChange={handleChange} /></div>
                  <div><Label>Auction Time</Label><Input name="auctionTime" type="time" value={form.auctionTime} onChange={handleChange} /></div>
                </div>
              </div>

              <div className="flex justify-end">
                <Button type="button" onClick={() => setStep(2)} disabled={!canGoStep2} className="gradient-primary border-0 text-primary-foreground hover:opacity-90">
                  Next: Team Rules →
                </Button>
              </div>
            </>
          )}

          {/* Step 2: Team Rules & Details */}
          {step === 2 && (
            <>
              <div>
                <h3 className="flex items-center gap-2 font-heading text-sm font-semibold text-foreground uppercase tracking-wide">
                  <Users className="h-4 w-4 text-primary" /> Team Rules & Limits
                </h3>
                <div className="mt-3 grid gap-4 sm:grid-cols-2">
                  <div><Label>Max Teams</Label><Input name="teamLimit" type="number" value={form.teamLimit} onChange={handleChange} required /></div>
                  <div><Label>Team Purse (₹)</Label><Input name="teamPurse" type="number" value={form.teamPurse} onChange={handleChange} required /></div>
                  <div><Label>Squad Limit (per team)</Label><Input name="squadLimit" type="number" value={form.squadLimit} onChange={handleChange} required /></div>
                  <div><Label>Max Players (total pool)</Label><Input name="playerLimit" type="number" value={form.playerLimit} onChange={handleChange} required /></div>
                </div>
              </div>

              <div>
                <h3 className="flex items-center gap-2 font-heading text-sm font-semibold text-foreground uppercase tracking-wide mt-4">
                  <UserCheck className="h-4 w-4 text-primary" /> Player Age Rules
                </h3>
                <div className="mt-3 grid gap-4 sm:grid-cols-2">
                  <div><Label>Min Age</Label><Input name="playerMinAge" type="number" value={form.playerMinAge} onChange={handleChange} /></div>
                  <div><Label>Max Age</Label><Input name="playerMaxAge" type="number" value={form.playerMaxAge} onChange={handleChange} /></div>
                </div>
              </div>

              <div className="flex justify-between gap-3 pt-2">
                <Button type="button" variant="outline" onClick={() => setStep(1)}>← Back</Button>
                <Button type="button" onClick={() => setStep(3)} disabled={!canGoStep3} className="gradient-primary border-0 text-primary-foreground hover:opacity-90">
                  Next: Player Fields →
                </Button>
              </div>
            </>
          )}

          {/* Step 3: Player Registration Fields */}
          {step === 3 && (
            <>
              <div>
                <h3 className="flex items-center gap-2 font-heading text-sm font-semibold text-foreground uppercase tracking-wide">
                  <UserCheck className="h-4 w-4 text-primary" /> Required Player Registration Fields
                </h3>
                <p className="mt-1 text-sm text-muted-foreground">
                  Select what information players must provide when joining this tournament.
                </p>
                <div className="mt-4 grid gap-2 sm:grid-cols-2">
                  {PLAYER_FIELD_OPTIONS.map(field => (
                    <button
                      key={field.key}
                      type="button"
                      onClick={() => toggleField(field.key)}
                      disabled={field.always}
                      className={`flex items-center gap-3 rounded-lg border px-4 py-3 text-left text-sm transition-all ${
                        requiredFields.includes(field.key)
                          ? "border-primary bg-primary/5 text-foreground"
                          : "border-border text-muted-foreground hover:border-primary/40"
                      } ${field.always ? "opacity-70 cursor-not-allowed" : ""}`}
                    >
                      <div className={`h-4 w-4 rounded border flex items-center justify-center transition-colors ${
                        requiredFields.includes(field.key) ? "border-primary bg-primary" : "border-muted-foreground"
                      }`}>
                        {requiredFields.includes(field.key) && (
                          <svg className="h-3 w-3 text-primary-foreground" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                          </svg>
                        )}
                      </div>
                      {field.label}
                      {field.always && <span className="text-xs text-muted-foreground ml-auto">(required)</span>}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex justify-between gap-3 pt-2">
                <Button type="button" variant="outline" onClick={() => setStep(2)}>← Back</Button>
                <div className="flex gap-3">
                  <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
                  <Button type="submit" disabled={loading} className="gradient-primary border-0 text-primary-foreground hover:opacity-90">
                    {loading ? "Creating..." : "Create Tournament"}
                  </Button>
                </div>
              </div>
            </>
          )}
        </form>
      </div>
    </div>
  );
}
