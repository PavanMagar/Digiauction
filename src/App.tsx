import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Index from "./pages/Index";
import SignUp from "./pages/SignUp";
import SignIn from "./pages/SignIn";
import OrganizerDashboard from "./pages/dashboard/OrganizerDashboard";
import TeamOwnerDashboard from "./pages/dashboard/TeamOwnerDashboard";
import PlayerDashboard from "./pages/dashboard/PlayerDashboard";
import TournamentDetail from "./pages/dashboard/TournamentDetail";
import TeamDetail from "./pages/dashboard/TeamDetail";
import PlayerTournamentDetail from "./pages/dashboard/PlayerTournamentDetail";
import ProfileSettings from "./pages/dashboard/ProfileSettings";
import NotFound from "./pages/NotFound";
import AuctionSpectator from "./pages/AuctionSpectator";
import ProjectDiagrams from "./pages/ProjectDiagrams";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Index />} />
          <Route path="/diagrams" element={<ProjectDiagrams />} />
          <Route path="/signup" element={<SignUp />} />
          <Route path="/signin" element={<SignIn />} />
          <Route path="/auction/live/:code" element={<AuctionSpectator />} />
          <Route path="/dashboard/organizer" element={<OrganizerDashboard />} />
          <Route path="/dashboard/organizer/tournaments" element={<OrganizerDashboard />} />
          <Route path="/dashboard/organizer/tournament/:id" element={<TournamentDetail />} />
          <Route path="/dashboard/team-owner" element={<TeamOwnerDashboard />} />
          <Route path="/dashboard/team-owner/teams" element={<TeamOwnerDashboard />} />
          <Route path="/dashboard/team-owner/team/:id" element={<TeamDetail />} />
          <Route path="/dashboard/player" element={<PlayerDashboard />} />
          <Route path="/dashboard/player/tournaments" element={<PlayerDashboard />} />
          <Route path="/dashboard/player/tournament/:id" element={<PlayerTournamentDetail />} />
          <Route path="/dashboard/profile" element={<ProfileSettings />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
