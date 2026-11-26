# 🏏 SportBid — Real-Time Online Sports Auction Platform

> A full-stack web application that enables real-time sports player auctions online — inspired by the IPL Mega Auction format. Organizers create tournaments, team owners bid on players, and players register to get auctioned — all in real-time.

![React](https://img.shields.io/badge/React-18.3-blue?logo=react)
![TypeScript](https://img.shields.io/badge/TypeScript-5.8-blue?logo=typescript)
![Supabase](https://img.shields.io/badge/Supabase-Backend-green?logo=supabase)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3.4-blue?logo=tailwindcss)
![Vite](https://img.shields.io/badge/Vite-5.4-purple?logo=vite)

---

## 📋 Table of Contents

- [Project Overview](#-project-overview)
- [Features](#-features)
- [System Architecture](#-system-architecture)
- [Technology Stack](#-technology-stack)
- [User Roles & Workflows](#-user-roles--workflows)
- [Database Schema](#-database-schema)
- [Project Structure](#-project-structure)
- [Database Setup (Supabase)](#-database-setup-supabase)
- [Local Development Setup](#-local-development-setup)
- [Deployment Guide](#-deployment-guide)
- [Environment Variables](#-environment-variables)
- [Screenshots](#-screenshots)

---

## 🎯 Project Overview

### Problem Statement

In local and amateur sports leagues (cricket, football, kabaddi, etc.), player auctions are typically conducted offline using spreadsheets, whiteboards, or verbal bidding. This process is:
- **Prone to errors** — manual tracking of bids, purse balances, and squad sizes
- **Not transparent** — spectators and remote participants cannot follow along
- **Difficult to manage** — organizers struggle with player approvals, team management, and real-time coordination

### Solution

**SportBid** is a web-based platform that digitizes the entire sports auction workflow:
- **Organizers** create tournaments with custom rules (purse limits, squad sizes, age restrictions)
- **Team Owners** register teams, join tournaments via unique codes, and bid on players in real-time
- **Players** register for tournaments and get auctioned with live bidding
- **Spectators** watch the auction live via a public shareable link — no login required

### Key Objectives
1. Provide a real-time, transparent auction experience similar to IPL/ISL mega auctions
2. Support multi-role authentication with role-specific dashboards
3. Enable real-time synchronization across all connected clients
4. Ensure data integrity with Row Level Security (RLS) policies
5. Provide a responsive, mobile-friendly interface

### Scope of the Project
- Multi-sport support (Cricket, Football, Basketball, Kabaddi, Volleyball, Hockey, Badminton)
- Role-based access control (Organizer, Team Owner, Player)
- Real-time auction with 45-second bid timers
- Tournament lifecycle management (Draft → Registration → Auction Live → Auction Complete → Completed)
- Public spectator view for live auction streaming
- Account management with cascading data cleanup on deletion

---

## ✨ Features

### For Organizers
- **Create Tournaments** — Multi-step form with tournament details, team rules, and customizable player registration fields
- **Manage Registrations** — Approve/reject team and player registrations with detailed info popups
- **Control Auctions** — Start/stop auctions, put players on bid, skip/force-sell, manage the entire auction flow
- **Edit Tournament Settings** — Modify tournament details, team limits, purse amounts, and age restrictions
- **Share Spectator Link** — Copy a public URL for anyone to watch the auction live
- **View Auction Results** — Post-auction summary with sold/unsold players and team compositions

### For Team Owners
- **Create Teams** — Register teams by verifying tournament codes
- **Real-Time Bidding** — Place bids with quick-bid buttons (+1L, +5L, +10L, +20L) and custom amounts
- **Live Purse Tracking** — Monitor remaining purse balance in real-time
- **Squad Management** — View acquired players with purchase prices
- **Withdraw from Tournament** — Leave a tournament with proper warnings

### For Players
- **Join Tournaments** — Enter tournament codes, fill required registration fields
- **Live Auction View** — Watch the auction in real-time (spectator mode)
- **Auction Results** — See if sold/unsold, purchase price, and acquiring team
- **Profile Management** — Unique Player ID, sports preferences, age
- **Withdraw from Tournament** — Leave before auction starts

### General
- **Responsive Design** — Fully responsive for mobile, tablet, and desktop
- **Real-Time Updates** — Supabase Realtime subscriptions for instant bid updates
- **Dark/Light Mode Support** — CSS custom properties for theming
- **Public Spectator Page** — No-login live auction view at `/auction/live/:code`
- **Secure Authentication** — Email-based signup with role selection
- **Account Deletion** — Full cascading cleanup of user data

---

## 🏗 System Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                        CLIENT (Browser)                      │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐   │
│  │ Landing  │  │  Auth    │  │Dashboard │  │Spectator │   │
│  │  Page    │  │  Pages   │  │  Pages   │  │  Page    │   │
│  └──────────┘  └──────────┘  └──────────┘  └──────────┘   │
│                         │                                    │
│              React + TypeScript + Tailwind CSS               │
│              React Router v6 + TanStack Query                │
│              Framer Motion (Animations)                       │
└──────────────────┬──────────────────────────────────────────┘
                   │ HTTPS / WebSocket
┌──────────────────▼──────────────────────────────────────────┐
│                    SUPABASE (Backend)                         │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐   │
│  │ Auth     │  │PostgreSQL│  │ Realtime │  │  RLS     │   │
│  │ Service  │  │ Database │  │ Engine   │  │ Policies │   │
│  └──────────┘  └──────────┘  └──────────┘  └──────────┘   │
│  ┌──────────┐  ┌──────────┐                                 │
│  │  Edge    │  │  Storage │                                 │
│  │Functions │  │ (Future) │                                 │
│  └──────────┘  └──────────┘                                 │
└─────────────────────────────────────────────────────────────┘
```

### Data Flow (Auction)
1. Organizer clicks "Put on Bid" → Updates `auction_state` table
2. Supabase Realtime broadcasts change to all subscribers
3. Team Owners see player details, place bids → Insert into `auction_bids`, update `auction_state`
4. Timer expires → Organizer clicks "Force Sell" or system processes highest bid
5. `tournament_players` updated (sold status), `teams` purse deducted
6. All clients (dashboards + spectator page) reflect changes instantly

---

## 🛠 Technology Stack

| Layer | Technology | Purpose |
|-------|-----------|---------|
| **Frontend Framework** | React 18.3 | UI component library |
| **Language** | TypeScript 5.8 | Type-safe development |
| **Build Tool** | Vite 5.4 | Fast HMR and bundling |
| **Styling** | Tailwind CSS 3.4 | Utility-first CSS |
| **UI Components** | shadcn/ui (Radix UI) | Accessible component primitives |
| **Animations** | Framer Motion 12 | Page transitions and micro-interactions |
| **Routing** | React Router v6 | Client-side routing |
| **State Management** | TanStack React Query | Server state caching |
| **Forms** | React Hook Form + Zod | Form validation |
| **Backend** | Supabase (PostgreSQL) | Database, Auth, Realtime |
| **Auth** | Supabase Auth | Email/password authentication |
| **Realtime** | Supabase Realtime | WebSocket-based live updates |
| **Icons** | Lucide React | SVG icon library |
| **Notifications** | Sonner | Toast notifications |
| **Charts** | Recharts | Data visualization (available) |

---

## 👥 User Roles & Workflows

### 1. Organizer Workflow
```
Sign Up (Organizer) → Create Tournament → Share Code → 
Approve Teams/Players → Start Auction → Put Players on Bid → 
Manage Timer/Skip/Force Sell → Stop Auction → View Results
```

### 2. Team Owner Workflow
```
Sign Up (Team Owner) → Enter Tournament Code → Create Team → 
Wait for Approval → Join Live Auction → Place Bids → 
Build Squad → View Final Squad
```

### 3. Player Workflow
```
Sign Up (Player) → Enter Tournament Code → Fill Registration → 
Wait for Approval → Watch Auction (Spectator) → 
View Sold/Unsold Status → See Team Assignment
```

### 4. Spectator (No Auth Required)
```
Open Spectator Link (/auction/live/:code) → 
View Tournament Info → Watch Live Bidding → 
See Sold Players → View Team Purses
```

---

## 🗃 Database Schema

### Entity Relationship Diagram

```
┌──────────────┐     ┌──────────────────┐     ┌──────────────┐
│  user_roles  │     │    profiles       │     │  tournaments │
├──────────────┤     ├──────────────────┤     ├──────────────┤
│ id (PK)      │     │ id (PK)          │     │ id (PK)      │
│ user_id (FK) │     │ user_id          │     │ organizer_id │
│ role (enum)  │     │ full_name        │     │ name         │
└──────────────┘     │ email            │     │ sports_type  │
                     │ role (enum)      │     │ location     │
                     │ org_name         │     │ start_date   │
                     │ player_code      │     │ end_date     │
                     │ sports[]         │     │ auction_date │
                     │ age, skill       │     │ auction_time │
                     │ experience       │     │ team_limit   │
                     │ base_price       │     │ team_purse   │
                     └──────────────────┘     │ squad_limit  │
                                              │ player_limit │
                                              │ status(enum) │
                                              │ unique_code  │
                                              └──────┬───────┘
                                                     │
                     ┌───────────────────────────────┼──────────────────┐
                     │                               │                  │
              ┌──────▼───────┐            ┌──────────▼────┐   ┌────────▼────────┐
              │    teams     │            │tournament_    │   │  auction_state  │
              ├──────────────┤            │  players      │   ├─────────────────┤
              │ id (PK)      │            ├───────────────┤   │ id (PK)         │
              │ owner_id     │            │ id (PK)       │   │ tournament_id   │
              │ tournament_id│◄───────────│ tournament_id │   │ is_active       │
              │ name         │            │ player_id     │   │ current_player  │
              │ sports_type  │            │ base_price    │   │ highest_bid     │
              │ status(enum) │            │ skill         │   │ highest_bidder  │
              │ remaining_   │            │ status(enum)  │   │ timer_duration  │
              │   purse      │            │ auction_status│   │ timer_started_at│
              │ unique_code  │            │ sold_price    │   └─────────────────┘
              └──────┬───────┘            │ sold_to_team  │
                     │                    └───────────────┘
              ┌──────▼───────┐
              │ auction_bids │
              ├──────────────┤
              │ id (PK)      │
              │ tournament_id│
              │ player_id    │
              │ team_id      │
              │ bid_amount   │
              │ created_at   │
              └──────────────┘
```

### Table Details

| Table | Description | Row Count Estimate |
|-------|-------------|-------------------|
| `user_roles` | Maps users to their role (organizer/team_owner/player) | 1 per user |
| `profiles` | Extended user information, auto-created on signup | 1 per user |
| `tournaments` | Tournament configuration and lifecycle state | Created by organizers |
| `teams` | Teams registered for tournaments | Multiple per tournament |
| `tournament_players` | Player registrations for tournaments | Multiple per tournament |
| `auction_state` | Current state of a live auction (1 per tournament) | 1 per tournament |
| `auction_bids` | Individual bid records during auctions | Many per auction |

### Enums

| Enum | Values |
|------|--------|
| `app_role` | `organizer`, `team_owner`, `player` |
| `participation_status` | `pending`, `approved`, `rejected` |
| `player_auction_status` | `unsold`, `sold` |
| `tournament_status` | `draft`, `registration`, `auction_live`, `auction_complete`, `completed` |

---

## 📁 Project Structure

```
sportbid/
├── public/                          # Static assets
│   ├── favicon.ico
│   ├── placeholder.svg
│   └── robots.txt
├── src/
│   ├── assets/                      # Image assets
│   │   └── hero-bg.jpg
│   ├── components/
│   │   ├── auction/                 # Auction-specific components
│   │   │   ├── AuctionControlPanel.tsx    # Organizer auction management
│   │   │   ├── AuctionLiveIndicator.tsx   # Pulsing "LIVE" banner
│   │   │   ├── PlayerAuctionPanel.tsx     # Player's auction view
│   │   │   ├── SpectatorLinkCard.tsx      # Share spectator URL
│   │   │   └── TeamAuctionPanel.tsx       # Team owner bidding interface
│   │   ├── layout/
│   │   │   ├── DashboardLayout.tsx        # Sidebar + header for dashboards
│   │   │   └── PublicLayout.tsx           # Navbar + footer for public pages
│   │   ├── organizer/
│   │   │   └── CreateTournamentModal.tsx  # Multi-step tournament creation
│   │   └── ui/                      # shadcn/ui components (40+ components)
│   │       ├── button.tsx
│   │       ├── card.tsx
│   │       ├── dialog.tsx
│   │       ├── input.tsx
│   │       ├── tabs.tsx
│   │       └── ... (40+ UI primitives)
│   ├── hooks/
│   │   ├── useAuth.ts               # Auth state + type exports
│   │   ├── use-mobile.tsx           # Mobile breakpoint detection
│   │   └── use-toast.ts            # Toast notification hook
│   ├── integrations/
│   │   └── supabase/
│   │       ├── client.ts            # Supabase client (auto-generated)
│   │       └── types.ts             # Database types (auto-generated)
│   ├── lib/
│   │   └── utils.ts                 # Utility functions (cn, etc.)
│   ├── pages/
│   │   ├── AuctionSpectator.tsx     # Public live auction view
│   │   ├── Index.tsx                # Landing page
│   │   ├── NotFound.tsx             # 404 page
│   │   ├── SignIn.tsx               # Login page
│   │   ├── SignUp.tsx               # Registration (role selection + form)
│   │   └── dashboard/
│   │       ├── OrganizerDashboard.tsx      # Organizer home
│   │       ├── TournamentDetail.tsx        # Tournament management (tabs)
│   │       ├── TeamOwnerDashboard.tsx      # Team owner home
│   │       ├── TeamDetail.tsx             # Team management (tabs)
│   │       ├── PlayerDashboard.tsx        # Player home
│   │       ├── PlayerTournamentDetail.tsx # Player's tournament view
│   │       └── ProfileSettings.tsx       # Profile editing + account deletion
│   ├── App.tsx                      # Root component with routes
│   ├── App.css                      # Additional styles
│   ├── index.css                    # Tailwind + CSS custom properties
│   └── main.tsx                     # Entry point
├── supabase/
│   ├── config.toml                  # Supabase project config
│   ├── setup.sql                    # Complete database setup script
│   └── migrations/                  # Migration files
├── .env                             # Environment variables
├── index.html                       # HTML entry point
├── package.json                     # Dependencies
├── tailwind.config.ts               # Tailwind configuration
├── tsconfig.json                    # TypeScript config
├── vite.config.ts                   # Vite configuration
└── README.md                        # This file
```

---

## 🗄 Database Setup (Supabase)

### Step 1: Create a Supabase Account

1. Go to [https://supabase.com](https://supabase.com)
2. Click **"Start your project"** and sign up with GitHub or email
3. Verify your email address if prompted

### Step 2: Create a New Project

1. Click **"New Project"** in the Supabase dashboard
2. Fill in the details:
   - **Name**: `sportbid` (or any name you prefer)
   - **Database Password**: Choose a strong password (save it securely)
   - **Region**: Select the region closest to your users
3. Click **"Create new project"**
4. Wait for the project to finish provisioning (1-2 minutes)

### Step 3: Get Your Project Credentials

1. Go to **Project Settings** (gear icon in sidebar) → **API**
2. Note down these values:
   - **Project URL** — e.g., `https://abcdefghijklmnop.supabase.co`
   - **Anon (public) key** — starts with `eyJhbGciOi...`
   - **Project Reference ID** — the `abcdefghijklmnop` part from the URL

### Step 4: Run the Database Setup SQL

1. Go to **SQL Editor** in the Supabase dashboard (left sidebar)
2. Click **"New Query"**
3. Open the file `supabase/setup.sql` from this project
4. Copy the **entire contents** of `setup.sql` and paste it into the SQL Editor
5. Click **"Run"** (or press Ctrl+Enter / Cmd+Enter)
6. You should see "Success. No rows returned" — this means all tables, functions, triggers, and policies were created

### Step 5: Verify the Setup

1. Go to **Table Editor** in the Supabase dashboard
2. You should see the following tables:
   - `user_roles`
   - `profiles`
   - `tournaments`
   - `teams`
   - `tournament_players`
   - `auction_state`
   - `auction_bids`
3. Go to **Authentication** → **Policies** and verify RLS policies are created for each table

### Step 6: Configure Authentication

1. Go to **Authentication** → **Providers** in the Supabase dashboard
2. **Email** provider should be enabled by default
3. **IMPORTANT**: Under **Authentication** → **Settings**:
   - Ensure **"Enable email confirmations"** is turned ON (recommended for production)
   - If you want to skip email confirmation for local development, you can turn it OFF temporarily
4. Under **URL Configuration**:
   - Set **Site URL** to your deployment URL (e.g., `http://localhost:8080` for local dev)
   - Add your deployment URLs to **Redirect URLs** (e.g., `http://localhost:8080/**`)

### Step 7: Enable Realtime (if not already)

The `setup.sql` script already enables Realtime for the required tables. To verify:

1. Go to **Database** → **Replication** in the Supabase dashboard
2. Under **Supabase Realtime**, ensure these tables have Realtime enabled:
   - `auction_state`
   - `auction_bids`
   - `tournament_players`
   - `teams`

---

## 💻 Local Development Setup

### Prerequisites

- **Node.js** v18 or later — [Install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating)
- **npm** v9 or later (comes with Node.js)
- **Git** — [Install Git](https://git-scm.com/downloads)
- A **Supabase** project (see [Database Setup](#-database-setup-supabase))

### Step 1: Clone the Repository

```bash
git clone <YOUR_GIT_URL>
cd sportbid
```

### Step 2: Install Dependencies

```bash
npm install
```

### Step 3: Configure Environment Variables

Create a `.env` file in the project root (or edit the existing one):

```env
VITE_SUPABASE_URL="https://YOUR_PROJECT_REF.supabase.co"
VITE_SUPABASE_PUBLISHABLE_KEY="your-anon-key-here"
VITE_SUPABASE_PROJECT_ID="YOUR_PROJECT_REF"
```

Replace:
- `YOUR_PROJECT_REF` with your Supabase project reference ID
- `your-anon-key-here` with your Supabase anon (public) key

### Step 4: Start the Development Server

```bash
npm run dev
```

The app will be available at **http://localhost:8080**

### Step 5: Test the Application

1. Open `http://localhost:8080` in your browser
2. Click **"Get Started"** to create an account
3. Choose a role (Organizer, Team Owner, or Player)
4. Fill in the registration form and sign up
5. Check your email for the confirmation link (if email confirmation is enabled)
6. Sign in and explore the dashboard

### Available Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start development server with HMR |
| `npm run build` | Build for production |
| `npm run build:dev` | Build with development mode |
| `npm run preview` | Preview production build locally |
| `npm run lint` | Run ESLint |
| `npm run test` | Run tests |
| `npm run test:watch` | Run tests in watch mode |

---

## 🚀 Deployment Guide

### Option 1: Deploy on Vercel (Recommended)

#### Step 1: Push to GitHub
```bash
git init
git add .
git commit -m "Initial commit"
git remote add origin https://github.com/YOUR_USERNAME/sportbid.git
git push -u origin main
```

#### Step 2: Connect to Vercel
1. Go to [https://vercel.com](https://vercel.com) and sign in with GitHub
2. Click **"Add New Project"**
3. Import your GitHub repository
4. Vercel will auto-detect Vite — no configuration needed

#### Step 3: Configure Environment Variables
In the Vercel project settings → **Environment Variables**, add:

| Variable | Value |
|----------|-------|
| `VITE_SUPABASE_URL` | `https://YOUR_PROJECT_REF.supabase.co` |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | `your-anon-key` |
| `VITE_SUPABASE_PROJECT_ID` | `YOUR_PROJECT_REF` |

#### Step 4: Configure Build Settings
Vercel should auto-detect these, but verify:
- **Framework Preset**: Vite
- **Build Command**: `npm run build`
- **Output Directory**: `dist`
- **Install Command**: `npm install`

#### Step 5: Deploy
Click **"Deploy"**. Vercel will build and deploy your app.

#### Step 6: Update Supabase Auth Settings
After deployment, go to Supabase Dashboard → **Authentication** → **URL Configuration**:
- Set **Site URL** to your Vercel URL (e.g., `https://sportbid.vercel.app`)
- Add `https://sportbid.vercel.app/**` to **Redirect URLs**

#### SPA Routing Fix
Create `vercel.json` in your project root:
```json
{
  "rewrites": [
    { "source": "/(.*)", "destination": "/index.html" }
  ]
}
```

---

### Option 2: Deploy on Render

#### Step 1: Push to GitHub
Same as Vercel (see above).

#### Step 2: Create a Render Static Site
1. Go to [https://render.com](https://render.com) and sign in
2. Click **"New"** → **"Static Site"**
3. Connect your GitHub repository

#### Step 3: Configure Build Settings
| Setting | Value |
|---------|-------|
| **Build Command** | `npm install && npm run build` |
| **Publish Directory** | `dist` |

#### Step 4: Add Environment Variables
In the Render dashboard → **Environment**:

| Variable | Value |
|----------|-------|
| `VITE_SUPABASE_URL` | `https://YOUR_PROJECT_REF.supabase.co` |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | `your-anon-key` |
| `VITE_SUPABASE_PROJECT_ID` | `YOUR_PROJECT_REF` |

#### Step 5: Configure SPA Routing
In Render dashboard → **Redirects/Rewrites**, add:
- **Source**: `/*`
- **Destination**: `/index.html`
- **Action**: Rewrite

#### Step 6: Deploy
Click **"Create Static Site"**. Render will build and deploy.

#### Step 7: Update Supabase Auth Settings
Same as Vercel — update Site URL and Redirect URLs in Supabase.

---

### Option 3: Deploy on Netlify

#### Step 1: Push to GitHub
Same as above.

#### Step 2: Create Netlify Site
1. Go to [https://app.netlify.com](https://app.netlify.com)
2. Click **"Add new site"** → **"Import an existing project"**
3. Connect your GitHub repository

#### Step 3: Configure Build Settings
| Setting | Value |
|---------|-------|
| **Build Command** | `npm run build` |
| **Publish Directory** | `dist` |

#### Step 4: Add Environment Variables
In Netlify → **Site settings** → **Environment variables**:

| Variable | Value |
|----------|-------|
| `VITE_SUPABASE_URL` | `https://YOUR_PROJECT_REF.supabase.co` |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | `your-anon-key` |
| `VITE_SUPABASE_PROJECT_ID` | `YOUR_PROJECT_REF` |

#### Step 5: SPA Routing Fix
Create `public/_redirects` file:
```
/*    /index.html   200
```

Or create `netlify.toml` in project root:
```toml
[[redirects]]
  from = "/*"
  to = "/index.html"
  status = 200
```

#### Step 6: Deploy
Click **"Deploy site"**.

#### Step 7: Update Supabase Auth Settings
Same as above.

---

### Option 4: Deploy on GitHub Pages

#### Step 1: Update `vite.config.ts`
Add the `base` option:
```ts
export default defineConfig(({ mode }) => ({
  base: '/sportbid/',  // Replace with your repo name
  // ... rest of config
}));
```

#### Step 2: Install gh-pages
```bash
npm install --save-dev gh-pages
```

#### Step 3: Add Deploy Script to `package.json`
```json
{
  "scripts": {
    "deploy": "npm run build && gh-pages -d dist"
  }
}
```

#### Step 4: Create `public/404.html`
Copy `index.html` content to `public/404.html` for SPA routing support.

#### Step 5: Deploy
```bash
npm run deploy
```

#### Step 6: Enable GitHub Pages
Go to your repo → **Settings** → **Pages** → Source: **gh-pages** branch.

---

### Option 5: Deploy with Docker

#### Create `Dockerfile`
```dockerfile
# Build stage
FROM node:18-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
ARG VITE_SUPABASE_URL
ARG VITE_SUPABASE_PUBLISHABLE_KEY
ARG VITE_SUPABASE_PROJECT_ID
RUN npm run build

# Production stage
FROM nginx:alpine
COPY --from=builder /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
```

#### Create `nginx.conf`
```nginx
server {
    listen 80;
    server_name localhost;
    root /usr/share/nginx/html;
    index index.html;

    location / {
        try_files $uri $uri/ /index.html;
    }
}
```

#### Build and Run
```bash
docker build \
  --build-arg VITE_SUPABASE_URL="https://YOUR_PROJECT_REF.supabase.co" \
  --build-arg VITE_SUPABASE_PUBLISHABLE_KEY="your-anon-key" \
  --build-arg VITE_SUPABASE_PROJECT_ID="YOUR_PROJECT_REF" \
  -t sportbid .

docker run -p 80:80 sportbid
```

---

### Option 6: Deploy on Railway

1. Go to [https://railway.app](https://railway.app) and sign in
2. Click **"New Project"** → **"Deploy from GitHub repo"**
3. Select your repository
4. Add environment variables (`VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, `VITE_SUPABASE_PROJECT_ID`)
5. Set build command: `npm run build`
6. Set start command: `npx serve dist -s -l 3000`
7. Railway will auto-deploy on every push

---

## 🔐 Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| `VITE_SUPABASE_URL` | ✅ | Your Supabase project URL |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | ✅ | Supabase anon (public) API key |
| `VITE_SUPABASE_PROJECT_ID` | ✅ | Supabase project reference ID |

> **Note**: All variables are prefixed with `VITE_` because Vite exposes these to the client-side code. These are **public/anon keys** and are safe to include in the frontend build. Never expose your Supabase `service_role` key in the frontend.

---

## 📸 Screenshots

> Add screenshots of your running application here for your college report.

| Page | Description |
|------|-------------|
| Landing Page | Hero section with features and how-it-works |
| Sign Up | Role selection + registration form |
| Organizer Dashboard | Tournament cards with status badges |
| Tournament Detail | Tabs for Teams, Players, Auction, Settings |
| Live Auction (Organizer) | 3-column layout: Player, Price+Timer, Bids |
| Live Auction (Team Owner) | Bidding interface with quick-bid buttons |
| Spectator Page | Public real-time auction view |
| Profile Settings | User info + account deletion |

---

## 📄 License

This project is developed as a college project for educational purposes.

---

## 👨‍💻 Contributors

- **[Your Name]** — Full Stack Developer

---

## 🙏 Acknowledgements

- [Supabase](https://supabase.com) — Backend as a Service
- [shadcn/ui](https://ui.shadcn.com) — UI component library
- [Tailwind CSS](https://tailwindcss.com) — CSS framework
- [Vite](https://vitejs.dev) — Build tool
