import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import mermaid from "mermaid";
import PublicLayout from "@/components/layout/PublicLayout";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Network, Database, Users, Boxes, Activity } from "lucide-react";

mermaid.initialize({
  startOnLoad: false,
  theme: "dark",
  themeVariables: {
    primaryColor: "#6366f1",
    primaryTextColor: "#e2e8f0",
    primaryBorderColor: "#818cf8",
    lineColor: "#94a3b8",
    secondaryColor: "#1e293b",
    tertiaryColor: "#0f172a",
    fontFamily: "DM Sans, sans-serif",
    fontSize: "14px",
  },
  flowchart: { htmlLabels: true, curve: "basis", padding: 20 },
  er: { fontSize: 12 },
});

const diagrams = [
  {
    id: "dfd",
    title: "Data Flow Diagram",
    icon: Network,
    description: "Shows how data flows between external entities (Organizer, Team Owner, Player, Spectator) and the system processes including authentication, tournament management, auction engine, and analytics.",
    code: `graph TB
    subgraph External_Entities["External Entities"]
        ORG["Organizer"]
        TO["Team Owner"]
        PL["Player"]
        SP["Spectator"]
    end
    subgraph Digiauction_System["Digiauction System"]
        direction TB
        P1["1.0 User Authentication"]
        P2["2.0 Tournament Management"]
        P3["3.0 Team Management"]
        P4["4.0 Player Registration"]
        P5["5.0 Auction Engine"]
        P6["6.0 Analytics"]
        P7["7.0 Spectator Broadcast"]
    end
    subgraph Data_Stores["Data Stores"]
        D1[("D1: Users/Profiles")]
        D2[("D2: Tournaments")]
        D3[("D3: Teams")]
        D4[("D4: Tournament Players")]
        D5[("D5: Auction State")]
        D6[("D6: Auction Bids")]
    end
    ORG -->|"Credentials, role"| P1
    TO -->|"Credentials, role"| P1
    PL -->|"Credentials, role"| P1
    P1 -->|"Session"| ORG
    P1 -->|"Session"| TO
    P1 -->|"Session"| PL
    P1 <-->|"R/W"| D1
    ORG -->|"Tournament details"| P2
    P2 -->|"Code, status"| ORG
    P2 <-->|"R/W"| D2
    TO -->|"Team info, code"| P3
    P3 -->|"Approval status"| TO
    P3 <-->|"R/W"| D3
    PL -->|"Code, player info"| P4
    P4 -->|"Reg. status"| PL
    P4 <-->|"R/W"| D4
    ORG -->|"Auction controls"| P5
    TO -->|"Place bid"| P5
    P5 -->|"Realtime updates"| ORG
    P5 -->|"Realtime updates"| TO
    P5 -->|"Realtime updates"| PL
    P5 <-->|"R/W"| D5
    P5 <-->|"R/W"| D6
    P5 -->|"Update sold"| D4
    P5 -->|"Update purse"| D3
    ORG -->|"Request"| P6
    P6 -->|"Stats"| ORG
    P6 -->|"Read"| D2
    P6 -->|"Read"| D3
    P6 -->|"Read"| D4
    P6 -->|"Read"| D6
    SP -->|"Access URL"| P7
    P7 -->|"Live feed"| SP
    P7 -->|"Read"| D5`,
  },
  {
    id: "erd",
    title: "Entity Relationship Diagram",
    icon: Database,
    description: "Defines all database entities, their attributes, data types, and relationships including Users, Profiles, Tournaments, Teams, Tournament Players, Auction State, and Auction Bids.",
    code: `erDiagram
    PROFILES {
        uuid id PK
        uuid user_id FK
        text full_name
        text email
        enum role
        text org_name
        text player_code
        int age
        text skill
        bigint base_price
    }
    TOURNAMENTS {
        uuid id PK
        uuid organizer_id FK
        text name
        text sports_type
        text location
        date start_date
        date end_date
        int team_limit
        bigint team_purse
        int squad_limit
        int player_limit
        jsonb required_player_fields
        enum status
        text unique_code
    }
    TEAMS {
        uuid id PK
        uuid owner_id FK
        uuid tournament_id FK
        text name
        text description
        enum status
        bigint remaining_purse
        text unique_code
    }
    TOURNAMENT_PLAYERS {
        uuid id PK
        uuid tournament_id FK
        uuid player_id FK
        bigint base_price
        text skill
        enum status
        enum auction_status
        bigint sold_price
        uuid sold_to_team_id FK
    }
    AUCTION_STATE {
        uuid id PK
        uuid tournament_id FK
        bool is_active
        uuid current_player_id
        bigint highest_bid
        uuid highest_bidder_team_id FK
        int timer_duration
    }
    AUCTION_BIDS {
        uuid id PK
        uuid tournament_id FK
        uuid player_id FK
        uuid team_id FK
        bigint bid_amount
    }
    USER_ROLES {
        uuid id PK
        uuid user_id FK
        enum role
    }
    PROFILES ||--o{ TOURNAMENTS : "organizes"
    PROFILES ||--o{ TEAMS : "owns"
    PROFILES ||--o{ TOURNAMENT_PLAYERS : "registers"
    PROFILES ||--|| USER_ROLES : "has role"
    TOURNAMENTS ||--o{ TEAMS : "has"
    TOURNAMENTS ||--o{ TOURNAMENT_PLAYERS : "has"
    TOURNAMENTS ||--|| AUCTION_STATE : "has"
    TOURNAMENTS ||--o{ AUCTION_BIDS : "records"
    TEAMS ||--o{ AUCTION_BIDS : "places"
    TEAMS ||--o{ TOURNAMENT_PLAYERS : "acquires"`,
  },
  {
    id: "usecase",
    title: "Use Case Diagram",
    icon: Users,
    description: "Maps all use cases for each actor: Organizer (create/manage tournaments, run auctions, view analytics), Team Owner (join tournaments, bid in auctions), Player (register, fill info), and Spectator (watch live auction).",
    code: `graph LR
    subgraph Actors
        A1(["Organizer"])
        A2(["Team Owner"])
        A3(["Player"])
        A4(["Spectator"])
    end
    subgraph Authentication
        UC1["Sign Up with Role"]
        UC2["Sign In / Sign Out"]
        UC3["Edit Profile"]
        UC4["Delete Account"]
    end
    subgraph Tournament_Mgmt["Tournament Management"]
        UC5["Create Tournament"]
        UC6["Configure Player Fields"]
        UC7["Approve/Reject Requests"]
        UC8["Remove Participants"]
        UC9["View Analytics"]
    end
    subgraph Auction_Mgmt["Auction"]
        UC10["Start/End Auction"]
        UC11["Select Player for Bid"]
        UC12["Sell / Mark Unsold"]
        UC13["Place Bid"]
        UC14["Share Spectator Link"]
    end
    subgraph Participation
        UC15["Join via Code"]
        UC16["Fill Required Info"]
        UC17["View Status"]
        UC18["Withdraw"]
    end
    subgraph Spectating
        UC19["Watch Live Auction"]
        UC20["View Bid History"]
    end
    A1 --- UC1
    A1 --- UC2
    A1 --- UC3
    A1 --- UC5
    A1 --- UC6
    A1 --- UC7
    A1 --- UC8
    A1 --- UC9
    A1 --- UC10
    A1 --- UC11
    A1 --- UC12
    A1 --- UC14
    A2 --- UC1
    A2 --- UC2
    A2 --- UC3
    A2 --- UC15
    A2 --- UC17
    A2 --- UC18
    A2 --- UC13
    A2 --- UC14
    A3 --- UC1
    A3 --- UC2
    A3 --- UC3
    A3 --- UC15
    A3 --- UC16
    A3 --- UC17
    A3 --- UC18
    A3 --- UC14
    A4 --- UC19
    A4 --- UC20`,
  },
  {
    id: "class",
    title: "Class Diagram",
    icon: Boxes,
    description: "Object-oriented representation of all system entities with their attributes, methods, and relationships including inheritance and associations between User, Profile, Tournament, Team, Player, and Auction classes.",
    code: `classDiagram
    class User {
        +uuid id
        +string email
        +signUp()
        +signIn()
        +signOut()
        +deleteAccount()
    }
    class UserRole {
        +uuid id
        +uuid user_id
        +app_role role
        +hasRole() bool
    }
    class Profile {
        +uuid id
        +uuid user_id
        +string full_name
        +string email
        +app_role role
        +string org_name
        +string player_code
        +int age
        +string skill
        +bigint base_price
        +updateProfile()
    }
    class Tournament {
        +uuid id
        +uuid organizer_id
        +string name
        +string sports_type
        +int team_limit
        +bigint team_purse
        +jsonb required_player_fields
        +tournament_status status
        +string unique_code
        +create()
        +update()
        +delete()
        +changeStatus()
    }
    class Team {
        +uuid id
        +uuid owner_id
        +uuid tournament_id
        +string name
        +bigint remaining_purse
        +string unique_code
        +joinTournament()
        +withdraw()
        +updatePurse()
    }
    class TournamentPlayer {
        +uuid id
        +uuid tournament_id
        +uuid player_id
        +bigint base_price
        +string skill
        +bigint sold_price
        +uuid sold_to_team_id
        +register()
        +withdraw()
        +markSold()
    }
    class AuctionState {
        +uuid id
        +uuid tournament_id
        +bool is_active
        +uuid current_player_id
        +bigint highest_bid
        +int timer_duration
        +startAuction()
        +stopAuction()
        +selectPlayer()
        +sellPlayer()
    }
    class AuctionBid {
        +uuid id
        +uuid tournament_id
        +uuid player_id
        +uuid team_id
        +bigint bid_amount
        +placeBid()
    }
    User "1" --> "1" Profile : has
    User "1" --> "1" UserRole : has
    Profile "1" --> "*" Tournament : organizes
    Profile "1" --> "*" Team : owns
    Profile "1" --> "*" TournamentPlayer : registers
    Tournament "1" --> "*" Team : contains
    Tournament "1" --> "*" TournamentPlayer : has
    Tournament "1" --> "1" AuctionState : has
    Tournament "1" --> "*" AuctionBid : records
    Team "1" --> "*" AuctionBid : places
    Team "1" --> "*" TournamentPlayer : acquires`,
  },
  {
    id: "activity",
    title: "Activity Diagram",
    icon: Activity,
    description: "Complete workflow from user registration through tournament creation, participant management, live auction bidding process, and spectator broadcast - showing all decision points and parallel activities.",
    code: `graph TD
    S(("Start"))
    E(("End"))
    S --> A1["User Visits Digiauction"]
    A1 --> A2{"Has Account?"}
    A2 -->|No| A3["Sign Up with Role"]
    A3 --> A4{"Role?"}
    A4 -->|Organizer| A5["Enter Org Details"]
    A4 -->|Team Owner| A6["Enter Name"]
    A4 -->|Player| A7["Enter Player Info"]
    A5 --> A8["Verify Email"]
    A6 --> A8
    A7 --> A8
    A8 --> A9["Sign In"]
    A2 -->|Yes| A9
    A9 --> A10{"Role?"}
    A10 -->|Organizer| O1["Dashboard"]
    O1 --> O2{"Action?"}
    O2 -->|Create| O3["Fill Tournament Form"]
    O3 --> O4["Set Player Fields"]
    O4 --> O5["Tournament Created"]
    O5 --> O2
    O2 -->|Manage| O6["Review Requests"]
    O6 --> O7["Verify Code/ID Offline"]
    O7 --> O8{"Decision?"}
    O8 -->|Approve| O9["Approved"]
    O8 -->|Reject| O10["Rejected"]
    O9 --> O2
    O10 --> O2
    O2 -->|Auction| O11["Start Auction"]
    O11 --> O12["Select Player"]
    O12 --> O13["Timer Starts"]
    O13 --> O14{"Bids?"}
    O14 -->|Yes| O15["Sell to Highest"]
    O14 -->|No| O16["Mark Unsold"]
    O15 --> O17{"More Players?"}
    O16 --> O17
    O17 -->|Yes| O12
    O17 -->|No| O18["End Auction"]
    O18 --> O2
    O2 -->|Analytics| O19["View Stats"]
    O19 --> O2
    O2 -->|Done| E
    A10 -->|Team Owner| T1["Dashboard"]
    T1 --> T2{"Action?"}
    T2 -->|Join| T3["Enter Code"]
    T3 --> T4["Confirm Details"]
    T4 --> T5["Submit Request"]
    T5 --> T2
    T2 -->|Bid| T6["Join Auction"]
    T6 --> T7["Place Bids"]
    T7 --> T2
    T2 -->|Done| E
    A10 -->|Player| P1["Dashboard"]
    P1 --> P2{"Action?"}
    P2 -->|Join| P3["Enter Code"]
    P3 --> P4["View Details"]
    P4 --> P5["Fill Required Fields"]
    P5 --> P6["Submit Request"]
    P6 --> P2
    P2 -->|Watch| P7["View Auction"]
    P7 --> P2
    P2 -->|Done| E`,
  },
];

function MermaidChart({ code, id }: { code: string; id: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [svg, setSvg] = useState("");

  useEffect(() => {
    const render = async () => {
      try {
        const uniqueId = `mermaid-${id}-${Date.now()}`;
        const { svg } = await mermaid.render(uniqueId, code);
        setSvg(svg);
      } catch (e) {
        console.error("Mermaid render error:", e);
      }
    };
    render();
  }, [code, id]);

  return (
    <div
      ref={ref}
      className="w-full overflow-x-auto rounded-xl border border-border bg-muted/30 p-4 sm:p-6"
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  );
}

export default function ProjectDiagrams() {
  return (
    <PublicLayout>
      <div className="container mx-auto px-4 py-8 sm:py-12 max-w-6xl">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <h1 className="text-2xl sm:text-3xl font-bold text-foreground font-heading mb-2">
            Project Diagrams
          </h1>
          <p className="text-muted-foreground text-sm sm:text-base">
            System design and architecture diagrams for Digiauction platform
          </p>
        </motion.div>

        <Tabs defaultValue="dfd" className="w-full">
          <TabsList className="w-full flex flex-wrap h-auto gap-1 bg-muted/50 p-1 rounded-xl mb-6">
            {diagrams.map((d) => (
              <TabsTrigger
                key={d.id}
                value={d.id}
                className="flex items-center gap-1.5 text-xs sm:text-sm px-3 py-2 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground rounded-lg"
              >
                <d.icon className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">{d.title}</span>
                <span className="sm:hidden">{d.title.split(" ")[0]}</span>
              </TabsTrigger>
            ))}
          </TabsList>

          {diagrams.map((d) => (
            <TabsContent key={d.id} value={d.id}>
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3 }}
              >
                <div className="mb-4 p-4 rounded-xl bg-card border border-border">
                  <h2 className="text-lg font-semibold text-foreground mb-1 flex items-center gap-2">
                    <d.icon className="h-5 w-5 text-primary" />
                    {d.title}
                  </h2>
                  <p className="text-muted-foreground text-sm">{d.description}</p>
                </div>
                <MermaidChart code={d.code} id={d.id} />
              </motion.div>
            </TabsContent>
          ))}
        </Tabs>
      </div>
    </PublicLayout>
  );
}
