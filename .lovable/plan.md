
# CarbonMaps — Build Plan

A polished hackathon demo of a Web3 GIS carbon credit protocol. **Zero paid APIs, zero API keys** — every Web3, satellite, and disaster feature is simulated. Lovable Cloud (Supabase) is the only real backend.

## Phase 1 — Design system + Landing page
- Set Tailwind theme tokens in `src/styles.css` to match the reference: forest `#1E4620` (primary), sky `#0EA5E9` (accent), `#F8FAFC` background, emerald success, amber warning, red alert. Inter font, rounded-2xl/3xl, soft shadows.
- Build `/` (route `src/routes/index.tsx`) matching the example HTML exactly:
  1. Sticky navbar with logo (Carbon in forest, Maps in sky), nav links, "🔌 Connect Wallet" pill (simulated, stores fake `0x…` address in Zustand).
  2. 2-col hero with badge, H1, subtext, CTAs; right side gradient panel with animated dotted radial "Satellite Matrix Active".
  3. Live metrics strip — 3 cards with animated count-up (Land Area, Fire Alerts, Latest NFT).
  4. 4 Core Pillars cards.
  5. 4 Ecosystem Modules (Mangrove/Seaweed/Forest/Peatland) with carbon factors.
  6. Marketplace preview — 3 project cards including one paused/locked.
  7. "How CarbonMaps Works" 4-step on forest-green band.
  8. Footer.

## Phase 2 — Lovable Cloud + Auth + Roles
- Enable Lovable Cloud.
- Migration creates: `profiles`, `user_roles` (enum: customer | consultant | admin) with `has_role()` security-definer fn, `projects`, `certifications`, `carbon_credits`, `transactions`, `disaster_alerts`. RLS + GRANTs per rules. Public can read available marketplace listings.
- `/login`, `/register` (role select), simulated wallet-connect modal.
- Seed 3 demo accounts via migration: `customer@demo`, `consultant@demo`, `admin@demo` (shared password).
- `_authenticated` layout route gating `/app/*`.

## Phase 3 — Role-aware dashboard
- `/app` redirects based on role.
- Customer dash: my projects, credits, quick links to Calculator/Map.
- Consultant dash (`/app/verify`): verification queue with audit notes + Approve/Request changes/Reject.
- Admin dash (`/app/admin`): KPI cards + Recharts charts + users/projects/transactions tables.

## Phase 4 — Carbon Calculator + Seaweed Engine
- `/app/calculator`: pick ecosystem + area → Carbon (tC), CO₂e (×3.67), CCT issuable, breakdown chart, "Mint Green NFT / Create Project" (writes row with fake `nft_token_id` + toast w/ fake Polygonscan link).
- `/app/seaweed-engine`: dedicated inputs (area, species, biomass, growth, cycles, C fraction, efficiency), KPI cards + Recharts line chart of biomass over cycles, "Export to project".

## Phase 5 — Interactive Map
- `/map` using `react-leaflet` + free OpenStreetMap tiles.
- Project polygons colored by status (green/amber/red), click → side panel.
- Customers draw polygon → `turf.js` computes area in Ha → register project.
- Fake "🛰️ Satellite View" toggle (switches to dark OSM tile variant).
- "Run AI Integrity Scan" button → 1.5s loader → random secure/anomaly result, updates `disaster_status`.

## Phase 6 — Marketplace + Certification
- `/marketplace`: grid + filters (ecosystem, verification status, price range). Paused projects locked.
- "Buy Credits" → simulated tx: insert into `transactions` with fake `tx_hash`, toast with Polygonscan-style link.
- `/app/certifications`: timeline state machine Draft → Submitted → Under Verification → Site Audit → Approved/Rejected. Customer uploads docs to Supabase Storage. On approval, credit lists with certificate ID + standard (Verra VCS / Gold Standard) + simulated NFT mint.

## Tech details
- Stack: React + Vite + TS + Tailwind (already in template), shadcn/ui, lucide-react, react-leaflet, @turf/turf, recharts, zustand (wallet state), TanStack Router file-based routes, TanStack Query for data.
- All Web3 (wallet address, tx_hash, token_id, MATIC prices) is generated client-side. No wagmi, no MetaMask, no RPC.
- Disaster scans and satellite metrics are random/seeded.
- Build order matches the phases above so each step is demoable.

## Out of scope
- Real blockchain calls, real satellite feeds, real fire/flood APIs, real payment rails. All simulated per the brief.
