# Profile Page Upgrade Plan

## Changes to `src/pages/Profile.tsx`

### 1. Imports
- Add: `salesService`, `LeaderboardEntry`, `LogOut`, `Medal`, `Award`
- Remove: `Separator`, `Loader2`

### 2. Data Fetching
- Fetch both agent data AND leaderboard in parallel via `Promise.all`
- Extract `currentEntry` from leaderboard to show orders count in stats

### 3. Layout (top to bottom)

**Hero Banner** (`rounded-2xl bg-gradient-to-br from-primary/20 via-surface to-surface`)
- Horizontal on desktop (`md:flex-row`), centered on mobile
- Large avatar (`size-20`, `ring-4 ring-white/80`) with initials fallback on primary bg
- Name, email below/beside
- Badge row: agent code (outline with `Award` icon, `bg-primary/10`), role (`Shield` icon), active/inactive status
- Member since text

**Stats Strip** (`grid grid-cols-2 md:grid-cols-4 gap-3`)
- 4 KPI cards, each with icon + label + value:
  - Total Sales (`TrendingUp` icon)
  - Commission (`Wallet` icon)
  - Commission Rate (`Percent` icon)
  - Orders (`Medal` icon) — from leaderboard currentEntry

**Info Cards Grid** (`md:grid md:grid-cols-2 md:gap-4`)
- **Personal Info** — MapPin (district), Phone (phone), Building (address), no separators
- **Commission Details** — Percent (rate), Tag (type), TrendingUp (total sales), Wallet (total commission), no separators
- **Bank Details** (conditional on any bank field existing) — Building (bank), MapPin (branch), Hash (account number)
- **Account** — Calendar (member since), Shield (role), Hash (user ID), active/inactive badge

### 4. Actions Row (`grid grid-cols-2 gap-3`)
- Change Password (outline, `KeyRound` icon)
- Sign Out (destructive, `LogOut` icon)

### 5. Leaderboard Section
- Heading row: `Medal` icon in primary color + "Leaderboard" title
- Embedded `<Leaderboard />` component (unchanged)
- No border-top separator needed

## No other files changed
- Leaderboard.tsx, LeaderboardRow.tsx remain untouched
- The leaderboard component already handles `currentUser` highlighting via the API
