# Plan: Carbon Credit Retirement + OpenWeather Map Layer

## Goals
1. Let users **retire purchased carbon credits** to claim a real CO₂ offset, generating a permanent retirement certificate.
2. Add an **OpenWeather layer** to the live map (temperature and/or precipitation) so visitors can see climate context around each project.
3. Keep English as the site language; no Thai/i18n work.

## 1. Carbon Credit Retirement

### New database table: `public.retirements`
```sql
CREATE TABLE public.retirements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  transaction_id uuid REFERENCES public.transactions(id) ON DELETE RESTRICT NOT NULL,
  buyer_id uuid NOT NULL,
  project_id uuid NOT NULL,
  credit_id uuid NOT NULL,
  volume_cct numeric NOT NULL CHECK (volume_cct > 0),
  reason text NOT NULL,
  beneficiary_name text,
  certificate_no text UNIQUE NOT NULL,
  created_at timestamptz DEFAULT now()
);
```
GRANT SELECT/INSERT to `authenticated`, ALL to `service_role`. RLS: users can only see/insert their own retirements.

### Backend (`src/lib/retirements.functions.ts`)
- `getMyRetirements()` — list authenticated user's retired credits with project + certificate details.
- `retireCredits(input)` — atomic RPC-backed action:
  - Validate the user owns the transaction / has enough unretired volume.
  - Generate a unique `RET-XXXXXX` certificate number.
  - Insert a retirement row and mark the transaction's retired volume.
  - Return the retirement record + certificate URL.
- RPC function `retire_credit(p_transaction_id, p_volume, p_reason, p_beneficiary)` using `SELECT ... FOR UPDATE` to avoid race conditions.

### Frontend
- `Portfolio` page: add a **Retire** button per purchase row that opens a modal asking for `volume`, `reason`, and optional `beneficiary name`.
- New route `/app/retirements` — a table of all retired credits with certificate numbers, dates, and CO₂ impact totals.
- New route `/retirement/$certNo` — public certificate page showing:
  - Retirement ID, date, beneficiary, reason, volume, CO₂e offset
  - Project name, ecosystem, region, standard
  - Verified badge + print-friendly layout
- Update `SiteNav` to include a "Retirements" link under the user menu.
- Update `Portfolio` KPIs to show "Retired credits" and "Active credits".

### Security
- Use `requireSupabaseAuth` for all retirement fns.
- RLS policies ensure users cannot retire credits they do not own.
- No raw error messages leak to the client.

## 2. OpenWeather Map Layer

### Data source
- OpenWeatherMap API (free tier): `https://api.openweathermap.org/data/2.5/weather` for current conditions + tile server for precipitation/temperature overlays.
- Requires an OpenWeather API key. We will add it as a secret once the user provides it.

### Backend (`src/lib/weather.functions.ts`)
- `getWeatherForProjects()` — fetch current weather for each project location, with server-side caching to avoid hitting API limits (same pattern as EONET caching).
- `getWeatherTileLayer()` — return the tile URL + attribution for the selected overlay (precipitation or temperature).
- Cache TTL configurable via env (`OPENWEATHER_CACHE_TTL_MINUTES`, default 30).

### Frontend (`src/routes/map.tsx`)
- Add a new layer toggle: **Weather** (Precipitation / Temperature / Off).
- Add a weather tile overlay from OpenWeather when a weather layer is active.
- Show current weather chips in the project popup (temperature, humidity, wind) when the weather layer is on.
- Add a legend for the selected weather layer.
- Keep the existing fire + carbon heat layers intact.

### Secrets needed
- `OPENWEATHER_API_KEY` (user-provided free API key from openweathermap.org).

## 3. Public Registry / Registry route
- Create the missing `/registry` route (currently linked in nav but has no page).
- It will show an anonymized table of all retired credits + issued certificates as a public transparency ledger.

## 4. Out of scope
- Real Stripe charging (kept as demo checkout for now; can be added later).
- Thai/English language toggle.
- Email notifications on retirement.

## 5. Verification
- Run `tsgo` typecheck after all changes.
- Use Playwright to verify: retirement modal → certificate page, and map weather toggle.
- Confirm RLS policies work by checking a different user cannot retire another user's credits.
