import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { Gavel, Trophy, Users, Zap, Shield, Globe, ArrowRight, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";

const fadeUp = {
  hidden: { opacity: 0, y: 24 },
  visible: (i: number) => ({
    opacity: 1, y: 0,
    transition: { delay: i * 0.1, duration: 0.5, ease: "easeOut" as const },
  }),
};

const features = [
  { icon: Gavel, title: "Live Auctions", description: "Real-time bidding with 45-second timers, just like IPL mega auctions." },
  { icon: Trophy, title: "Tournament Management", description: "Create and manage tournaments with custom rules, purse limits, and squad sizes." },
  { icon: Users, title: "Multi-Role System", description: "Organizers, Team Owners, and Players — each with dedicated dashboards." },
  { icon: Zap, title: "Real-Time Updates", description: "Instant bid updates, live squad building, and synchronized auction feeds." },
  { icon: Shield, title: "Secure & Verified", description: "Unique codes for teams and tournaments prevent unauthorized access." },
  { icon: Globe, title: "Any Sport, Anywhere", description: "Cricket, football, basketball — run auctions for any sport online." },
];

const steps = [
  { step: "01", title: "Sign Up & Choose Role", description: "Register as an Organizer, Team Owner, or Player with role-specific profiles." },
  { step: "02", title: "Create or Join Tournament", description: "Organizers set up tournaments, teams and players join via unique codes." },
  { step: "03", title: "Build Squads via Auction", description: "Go live with real-time bidding — team owners compete to build the best squad." },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-background overflow-x-hidden">
      {/* Navbar */}
      <nav className="fixed top-0 left-0 right-0 z-50 border-b border-border bg-card/95 backdrop-blur-sm">
        <div className="container mx-auto flex items-center justify-between px-4 sm:px-6 py-3">
          <Link to="/" className="flex items-center gap-2">
            <div className="flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-lg gradient-primary">
              <Gavel className="h-4 w-4 sm:h-5 sm:w-5 text-primary-foreground" />
            </div>
            <span className="font-heading text-lg sm:text-xl font-bold text-foreground">
              Digi<span className="gradient-text">auction</span>
            </span>
          </Link>
          <div className="hidden items-center gap-8 md:flex">
            <a href="#features" className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground">Features</a>
            <a href="#how-it-works" className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground">How It Works</a>
          </div>
          <div className="flex items-center gap-2 sm:gap-3">
            <Button variant="ghost" asChild size="sm" className="text-muted-foreground hover:text-foreground text-xs sm:text-sm">
              <Link to="/signin">Sign In</Link>
            </Button>
            <Button asChild size="sm" className="gradient-primary border-0 text-primary-foreground hover:opacity-90 text-xs sm:text-sm">
              <Link to="/signup">Get Started <ArrowRight className="h-3.5 w-3.5 ml-1" /></Link>
            </Button>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="relative flex min-h-[85vh] sm:min-h-[90vh] items-center pt-16 sm:pt-20">
        <div className="container relative z-10 mx-auto px-4 sm:px-6">
          <div className="max-w-2xl mx-auto text-center">
            <motion.div initial="hidden" animate="visible">
              <motion.div variants={fadeUp} custom={0} className="mb-4 sm:mb-6 inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 sm:px-4 py-1.5 sm:py-2 text-xs sm:text-sm font-medium text-muted-foreground shadow-sm">
                <Sparkles className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-primary" />
                Live Sports Auctions — Online
              </motion.div>
              <motion.h1 variants={fadeUp} custom={1} className="font-heading text-3xl font-bold leading-tight text-foreground sm:text-5xl lg:text-6xl">
                Build Your Dream
                <span className="gradient-text"> Squad</span> in
                Real-Time
              </motion.h1>
              <motion.p variants={fadeUp} custom={2} className="mt-4 sm:mt-6 text-sm sm:text-lg leading-relaxed text-muted-foreground max-w-xl mx-auto">
                The ultimate online sports auction platform. Organize tournaments,
                bid on players, and build championship-winning teams — just like the IPL mega auction.
              </motion.p>
              <motion.div variants={fadeUp} custom={3} className="mt-6 sm:mt-8 flex flex-col sm:flex-row flex-wrap justify-center gap-3 sm:gap-4">
                <Button size="lg" asChild className="gradient-primary border-0 px-6 sm:px-8 text-primary-foreground hover:opacity-90 h-11 sm:h-12 text-sm sm:text-base">
                  <Link to="/signup">Start Auctioning <ArrowRight className="h-4 w-4 ml-1" /></Link>
                </Button>
                <Button size="lg" variant="outline" asChild className="h-11 sm:h-12 text-sm sm:text-base">
                  <a href="#how-it-works">See How It Works</a>
                </Button>
              </motion.div>
              <motion.div variants={fadeUp} custom={4} className="mt-10 sm:mt-14 flex justify-center gap-8 sm:gap-12">
                {[
                  { label: "Tournaments", value: "500+" },
                  { label: "Players", value: "10K+" },
                  { label: "Live Bids", value: "1M+" },
                ].map((stat) => (
                  <div key={stat.label} className="text-center">
                    <div className="font-heading text-xl sm:text-2xl font-bold gradient-text">{stat.value}</div>
                    <div className="text-xs sm:text-sm text-muted-foreground">{stat.label}</div>
                  </div>
                ))}
              </motion.div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="py-14 sm:py-24 border-y border-border">
        <div className="container mx-auto px-4 sm:px-6">
          <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="mb-8 sm:mb-14 text-center">
            <h2 className="font-heading text-2xl font-bold text-foreground sm:text-4xl">
              Everything You Need for <span className="gradient-text">Sports Auctions</span>
            </h2>
            <p className="mx-auto mt-3 sm:mt-4 max-w-2xl text-sm sm:text-base text-muted-foreground">
              A complete platform designed for organizers, team owners, and players.
            </p>
          </motion.div>
          <div className="grid gap-4 sm:gap-6 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((feature, i) => (
              <motion.div
                key={feature.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.08 }}
                className="group rounded-xl border border-border bg-card p-5 sm:p-7 shadow-sm transition-all hover:shadow-md hover:border-primary/30"
              >
                <div className="mb-3 sm:mb-4 flex h-10 w-10 sm:h-11 sm:w-11 items-center justify-center rounded-lg gradient-primary">
                  <feature.icon className="h-4 w-4 sm:h-5 sm:w-5 text-primary-foreground" />
                </div>
                <h3 className="font-heading text-base sm:text-lg font-semibold text-foreground">{feature.title}</h3>
                <p className="mt-1.5 sm:mt-2 text-xs sm:text-sm leading-relaxed text-muted-foreground">{feature.description}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="py-14 sm:py-24">
        <div className="container mx-auto px-4 sm:px-6">
          <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="mb-8 sm:mb-14 text-center">
            <h2 className="font-heading text-2xl font-bold text-foreground sm:text-4xl">
              How <span className="gradient-text">Digiauction</span> Works
            </h2>
            <p className="mx-auto mt-3 sm:mt-4 max-w-2xl text-sm sm:text-base text-muted-foreground">Three simple steps to go from signup to live auction.</p>
          </motion.div>
          <div className="grid gap-4 sm:gap-8 grid-cols-1 md:grid-cols-3">
            {steps.map((item, i) => (
              <motion.div
                key={item.step}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.15 }}
                className="rounded-xl border border-border bg-card p-6 sm:p-8 shadow-sm"
              >
                <span className="font-heading text-4xl sm:text-5xl font-bold text-primary/15">{item.step}</span>
                <h3 className="mt-2 sm:mt-3 font-heading text-lg sm:text-xl font-semibold text-foreground">{item.title}</h3>
                <p className="mt-1.5 sm:mt-2 text-xs sm:text-sm text-muted-foreground">{item.description}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-14 sm:py-24">
        <div className="container mx-auto px-4 sm:px-6">
          <motion.div
            initial={{ opacity: 0, scale: 0.97 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            className="rounded-2xl gradient-primary p-8 sm:p-12 text-center md:p-20 shadow-lg"
          >
            <h2 className="font-heading text-2xl font-bold text-primary-foreground sm:text-4xl">
              Ready to Run Your First Auction?
            </h2>
            <p className="mx-auto mt-3 sm:mt-4 max-w-xl text-sm sm:text-base text-primary-foreground/80">
              Join thousands of sports enthusiasts already using Digiauction.
            </p>
            <div className="mt-6 sm:mt-8">
              <Button size="lg" asChild className="bg-card text-foreground px-6 sm:px-8 hover:bg-card/90 h-11 sm:h-12 shadow-md text-sm sm:text-base">
                <Link to="/signup">Create Free Account <ArrowRight className="h-4 w-4 ml-1" /></Link>
              </Button>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border py-8 sm:py-10">
        <div className="container mx-auto flex flex-col items-center justify-between gap-4 px-4 sm:px-6 md:flex-row">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg gradient-primary">
              <Gavel className="h-4 w-4 text-primary-foreground" />
            </div>
            <span className="font-heading font-bold text-foreground">Digiauction</span>
          </div>
          <p className="text-sm text-muted-foreground">© 2026 Digiauction. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}
