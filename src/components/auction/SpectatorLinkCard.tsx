import { Copy, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

interface SpectatorLinkCardProps {
  tournamentCode: string;
}

export default function SpectatorLinkCard({ tournamentCode }: SpectatorLinkCardProps) {
  const spectatorUrl = `${window.location.origin}/auction/live/${tournamentCode}`;

  const copyLink = () => {
    navigator.clipboard.writeText(spectatorUrl);
    toast.success("Spectator link copied!");
  };

  return (
    <div className="rounded-xl border border-border bg-card p-4 shadow-sm">
      <div className="flex items-center justify-between">
        <div>
          <h4 className="text-sm font-semibold text-foreground flex items-center gap-2">
            <ExternalLink className="h-4 w-4 text-primary" /> Spectator Link
          </h4>
          <p className="text-xs text-muted-foreground mt-0.5">Share this link for anyone to watch the auction live</p>
        </div>
        <Button variant="outline" size="sm" onClick={copyLink} className="gap-1.5 shrink-0">
          <Copy className="h-3.5 w-3.5" /> Copy Link
        </Button>
      </div>
      <div className="mt-2 rounded-lg bg-muted px-3 py-2 text-xs font-mono text-muted-foreground truncate">
        {spectatorUrl}
      </div>
    </div>
  );
}
