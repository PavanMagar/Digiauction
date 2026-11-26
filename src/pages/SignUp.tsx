import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Eye, EyeOff, Trophy, Users, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import PublicLayout from "@/components/layout/PublicLayout";

type Role = "organizer" | "team_owner" | "player";

const roles: { value: Role; label: string; icon: typeof Trophy; description: string }[] = [
  { value: "organizer", label: "Organizer", icon: Trophy, description: "Create & manage tournaments and auctions" },
  { value: "team_owner", label: "Team Owner", icon: Users, description: "Build teams & bid on players in auctions" },
  { value: "player", label: "Player", icon: User, description: "Register to participate & get auctioned" },
];

export default function SignUp() {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [role, setRole] = useState<Role | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    name: "", email: "", password: "", orgName: "", teamExperience: "", sports: "", age: "", experience: "",
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!role) return;
    setLoading(true);
    try {
      const { error } = await supabase.auth.signUp({
        email: form.email,
        password: form.password,
        options: {
          emailRedirectTo: window.location.origin,
          data: {
            full_name: form.name,
            role,
            ...(role === "organizer" && { org_name: form.orgName }),
            ...(role === "team_owner" && { team_experience: form.teamExperience }),
            ...(role === "player" && {
              sports: form.sports,
              age: form.age,
              experience: form.experience,
            }),
          },
        },
      });
      if (error) throw error;
      toast.success("Account created! Check your email to confirm.");
      navigate("/signin");
    } catch (err: any) {
      toast.error(err.message || "Sign up failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <PublicLayout>
      <div className="flex items-center justify-center px-4 py-8 sm:py-12">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="w-full max-w-lg rounded-xl border border-border bg-card p-5 sm:p-8 shadow-sm"
        >
          <h1 className="font-heading text-xl sm:text-2xl font-bold text-center text-foreground">Create Your Account</h1>
          <p className="mt-1 text-center text-xs sm:text-sm text-muted-foreground">
            {step === 1 ? "Choose your role to get started" : "Fill in your details"}
          </p>

          <form onSubmit={handleSignUp} className="mt-8 space-y-5">
            {step === 1 && (
              <div className="space-y-3">
                {roles.map((r) => (
                  <button
                    key={r.value}
                    type="button"
                    onClick={() => { setRole(r.value); setStep(2); }}
                    className={`flex w-full items-center gap-4 rounded-lg border p-4 text-left transition-all ${
                      role === r.value ? "border-primary bg-primary/5" : "border-border hover:border-primary/40"
                    }`}
                  >
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg gradient-primary">
                      <r.icon className="h-5 w-5 text-primary-foreground" />
                    </div>
                    <div>
                      <div className="font-heading font-semibold text-foreground">{r.label}</div>
                      <div className="text-sm text-muted-foreground">{r.description}</div>
                    </div>
                  </button>
                ))}
              </div>
            )}

            {step === 2 && role && (
              <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="space-y-4">
                <button type="button" onClick={() => setStep(1)} className="text-sm text-primary hover:underline">
                  ← Change role ({roles.find(r => r.value === role)?.label})
                </button>
                <div>
                  <Label htmlFor="name">Full Name</Label>
                  <Input id="name" name="name" value={form.name} onChange={handleChange} required placeholder="John Doe" />
                </div>
                <div>
                  <Label htmlFor="email">Email</Label>
                  <Input id="email" name="email" type="email" value={form.email} onChange={handleChange} required placeholder="you@example.com" />
                </div>
                <div className="relative">
                  <Label htmlFor="password">Password</Label>
                  <Input id="password" name="password" type={showPassword ? "text" : "password"} value={form.password} onChange={handleChange} required minLength={6} placeholder="Min 6 characters" />
                  <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-8 text-muted-foreground">
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>

                {role === "organizer" && (
                  <div>
                    <Label htmlFor="orgName">Organization Name</Label>
                    <Input id="orgName" name="orgName" value={form.orgName} onChange={handleChange} placeholder="Your org or league name" />
                  </div>
                )}

                {role === "team_owner" && (
                  <div>
                    <Label htmlFor="teamExperience">Team Management Experience</Label>
                    <Input id="teamExperience" name="teamExperience" value={form.teamExperience} onChange={handleChange} placeholder="e.g. 5 years in local cricket" />
                  </div>
                )}

                {role === "player" && (
                  <>
                    <div>
                      <Label htmlFor="sports">Sports (comma separated)</Label>
                      <Input id="sports" name="sports" value={form.sports} onChange={handleChange} placeholder="Cricket, Football" />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label htmlFor="age">Age</Label>
                        <Input id="age" name="age" type="number" value={form.age} onChange={handleChange} placeholder="25" />
                      </div>
                      <div>
                        <Label htmlFor="experience">Experience</Label>
                        <Input id="experience" name="experience" value={form.experience} onChange={handleChange} placeholder="3 years" />
                      </div>
                    </div>
                  </>
                )}

                <Button type="submit" disabled={loading} className="w-full gradient-primary border-0 text-primary-foreground hover:opacity-90 h-11">
                  {loading ? "Creating Account..." : "Create Account"}
                </Button>
              </motion.div>
            )}
          </form>

          <p className="mt-6 text-center text-sm text-muted-foreground">
            Already have an account?{" "}
            <Link to="/signin" className="font-medium text-primary hover:underline">Sign In</Link>
          </p>
        </motion.div>
      </div>
    </PublicLayout>
  );
}
