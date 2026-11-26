import { Radio } from "lucide-react";

interface AuctionLiveIndicatorProps {
  tournamentName?: string;
  className?: string;
}

export default function AuctionLiveIndicator({ tournamentName, className = "" }: AuctionLiveIndicatorProps) {
  return (
    <div className={`flex items-center gap-2.5 rounded-lg bg-destructive/10 border border-destructive/20 px-4 py-2.5 ${className}`}>
      <div className="relative flex h-2.5 w-2.5">
        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-destructive opacity-75" />
        <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-destructive" />
      </div>
      <div>
        <span className="text-sm font-semibold text-destructive">AUCTION LIVE</span>
        {tournamentName && (
          <span className="text-xs text-destructive/80 ml-2">— {tournamentName}</span>
        )}
      </div>
    </div>
  );
}
