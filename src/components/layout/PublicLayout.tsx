import { Link } from "react-router-dom";
import { Gavel, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-background flex flex-col">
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

      {/* Main content */}
      <main className="flex-1 pt-16">
        {children}
      </main>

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
