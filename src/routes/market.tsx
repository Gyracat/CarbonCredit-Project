import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import {
  TrendingUp,
  TrendingDown,
  Activity,
  ArrowUpRight,
  Database,
  MapPin,
} from "lucide-react";
import { SiteNav, SiteFooter } from "@/components/landing/site-chrome";
import { VcmLiveIndex } from "@/components/vcm-live-index";
import {
  getCarbonPriceHistory,
  CARBON_MARKETS,
  type CarbonPriceHistory,
  type MarketKey,
} from "@/lib/carbon-price.functions";

export const Route = createFileRoute("/market")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Global Carbon Markets — CarbonMaps" },
      {
        name: "description",
        content: "Carbon allowance prices across major market jurisdictions, prepared for live provider integration.",
      },
    ],
  }),
  component: MarketPage,
});

const TF = [
  { d: 30, label: "1M" },
  { d: 90, label: "3M" },
  { d: 365, label: "1Y" },
];

function fmtPrice(n: number, currency = "USD") {
  try {
    return new Intl.NumberFormat(undefined, {
      style: "currency",
      currency,
      maximumFractionDigits: n >= 1000 ? 0 : n >= 10 ? 2 : 3,
    }).format(n);
  } catch {
    return `${currency} ${n.toFixed(2)}`;
  }
}

function fmtDate(t: number) {
  return new Date(t).toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

function useMarket(market: MarketKey, days: number) {
  const fetcher = useServerFn(getCarbonPriceHistory);
  return useQuery<CarbonPriceHistory>({
    queryKey: ["carbon-market", market, days],
    queryFn: () => fetcher({ data: { market, days } }),
    staleTime: 15 * 60 * 1000,
  });
}

function MarketPage() {
  const [days, setDays] = useState(90);
  const [selected, setSelected] = useState<MarketKey>("eu");

  const eu = useMarket("eu", days);
  const uk = useMarket("uk", days);
  const china = useMarket("china", days);
  const korea = useMarket("korea", days);
  const nz = useMarket("nz", days);
  const thailand = useMarket("thailand", days);

  const byKey: Record<MarketKey, ReturnType<typeof useMarket>> = {
    eu,
    uk,
    china,
    korea,
    nz,
    thailand,
  };

  const active = byKey[selected].data;
  const up = (active?.changePct ?? 0) >= 0;
  const accent = up ? "#1E4620" : "#DC2626";
  const hi = active?.series.length ? Math.max(...active.series.map((p) => p.price)) : null;
  const lo = active?.series.length ? Math.min(...active.series.map((p) => p.price)) : null;

  return (
    <div className="min-h-screen bg-naturebag">
      <SiteNav />
      <main className="mx-auto max-w-6xl px-6 py-8">
        <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="flex items-center gap-2 text-3xl font-bold text-foreground">
              <Activity className="size-7 text-sky" /> Global Carbon Markets
            </h1>
            <p className="mt-1 text-muted-foreground">
              Carbon allowance prices by market jurisdiction — ready for licensed live-data providers.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800">
            <Database className="size-3.5" /> ETS prices: demo · VCM: live
          </span>
        </header>

        <VcmLiveIndex />

        <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {(Object.keys(CARBON_MARKETS) as MarketKey[]).map((key) => (
            <MarketTicker
              key={key}
              marketKey={key}
              q={byKey[key]}
              selected={selected === key}
              onClick={() => setSelected(key)}
            />
          ))}
        </div>

        <section className="rounded-2xl border border-border bg-white p-6">
          <div className="mb-4 flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                <span>{active?.name}</span>
                <span>·</span>
                <span className="font-mono">{active?.label}</span>
                {active?.frequency && (
                  <span className="rounded-full bg-naturebag px-2 py-0.5 text-[11px] font-semibold text-foreground">
                    {active.frequency}
                  </span>
                )}
              </div>
              <div className="mt-1 flex flex-wrap items-baseline gap-3">
                <span className="text-3xl font-extrabold text-foreground">
                  {active?.current != null ? fmtPrice(active.current, active.currency) : "—"}
                </span>
                {active?.changePct != null && (
                  <span className={`inline-flex items-center gap-1 text-sm font-semibold ${up ? "text-forest" : "text-red-600"}`}>
                    {up ? <TrendingUp className="size-4" /> : <TrendingDown className="size-4" />}
                    {up ? "+" : ""}{active.changePct.toFixed(1)}% · {TF.find((t) => t.d === days)?.label}
                  </span>
                )}
              </div>
              {active && (
                <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                  <span className="inline-flex items-center gap-1"><MapPin className="size-3" />{active.jurisdiction}</span>
                  <span>{active.countries}</span>
                  <span>Updated {new Date(active.updatedAt).toLocaleString()}</span>
                </div>
              )}
            </div>

            <div className="flex gap-1 rounded-lg bg-naturebag p-1">
              {TF.map((t) => (
                <button
                  key={t.d}
                  onClick={() => setDays(t.d)}
                  className={`rounded-md px-3 py-1.5 text-sm font-semibold transition ${
                    days === t.d ? "bg-white text-forest shadow-sm" : "text-muted-foreground"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          <div className="h-80 w-full">
            {byKey[selected].isLoading ? (
              <div className="h-full w-full animate-pulse rounded-xl bg-naturebag" />
            ) : active && active.series.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={active.series} margin={{ top: 8, right: 8, bottom: 0, left: 8 }}>
                  <defs>
                    <linearGradient id="mkt" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor={accent} stopOpacity={0.28} />
                      <stop offset="100%" stopColor={accent} stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <XAxis dataKey="t" tickFormatter={fmtDate} tick={{ fontSize: 11, fill: "#94a3b8" }} minTickGap={48} axisLine={false} tickLine={false} />
                  <YAxis dataKey="price" domain={["auto", "auto"]} tick={{ fontSize: 11, fill: "#94a3b8" }} tickFormatter={(v) => fmtPrice(Number(v), active.currency)} width={82} axisLine={false} tickLine={false} />
                  <Tooltip
                    formatter={(v: number | string) => [fmtPrice(Number(v), active.currency), "Price"]}
                    labelFormatter={(t: number | string) => new Date(Number(t)).toLocaleDateString()}
                    contentStyle={{ borderRadius: 12, border: "1px solid #e2e8f0", fontSize: 12 }}
                  />
                  <Area type="monotone" dataKey="price" stroke={accent} strokeWidth={2} fill="url(#mkt)" />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
                Price data unavailable right now.
              </div>
            )}
          </div>

          {active && active.series.length > 0 && (
            <div className="mt-5 grid grid-cols-2 gap-3 border-t border-border pt-5 sm:grid-cols-4">
              <Stat label="Current" value={active.current != null ? fmtPrice(active.current, active.currency) : "—"} />
              <Stat label={`${TF.find((t) => t.d === days)?.label} change`} value={active.changePct != null ? `${active.changePct >= 0 ? "+" : ""}${active.changePct.toFixed(1)}%` : "—"} tone={up ? "text-forest" : "text-red-600"} />
              <Stat label="Period high" value={hi != null ? fmtPrice(hi, active.currency) : "—"} />
              <Stat label="Period low" value={lo != null ? fmtPrice(lo, active.currency) : "—"} />
            </div>
          )}
        </section>

        <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
          Voluntary-market figures above are live from Carbonmark. The compliance ETS chart below still uses demo data —
          replace the adapter in
          <span className="mx-1 font-mono">src/lib/carbon-price.functions.ts</span>
          with ICE, EEX, Databento, TGO, or another licensed provider before publishing prices as live.
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}

function MarketTicker({
  marketKey,
  q,
  selected,
  onClick,
}: {
  marketKey: MarketKey;
  q: ReturnType<typeof useMarket>;
  selected: boolean;
  onClick: () => void;
}) {
  const meta = CARBON_MARKETS[marketKey];
  const data = q.data;
  const up = (data?.changePct ?? 0) >= 0;
  const color = up ? "#1E4620" : "#DC2626";

  return (
    <button
      onClick={onClick}
      className={`rounded-2xl border bg-white p-4 text-left transition ${
        selected ? "border-forest shadow-md ring-1 ring-forest/20" : "border-border hover:border-forest/40"
      }`}
    >
      <div className="flex items-center justify-between gap-3">
        <div>
          <div className="font-bold text-foreground">{meta.label}</div>
          <div className="text-[11px] text-muted-foreground">{meta.name}</div>
        </div>
        {selected && <ArrowUpRight className="size-4 text-forest" />}
      </div>

      <div className="mt-2 flex items-end justify-between gap-2">
        <div>
          <div className="text-xl font-extrabold text-foreground">
            {q.isLoading ? "…" : data?.current != null ? fmtPrice(data.current, data.currency) : "—"}
          </div>
          {data?.changePct != null && (
            <div className={`text-xs font-semibold ${up ? "text-forest" : "text-red-600"}`}>
              {up ? "▲" : "▼"} {Math.abs(data.changePct).toFixed(1)}%
            </div>
          )}
          <div className="mt-1 text-[10px] text-muted-foreground">{meta.frequency}</div>
        </div>

        <div className="h-10 w-24">
          {data && data.series.length > 1 && (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.series} margin={{ top: 2, right: 0, bottom: 0, left: 0 }}>
                <defs>
                  <linearGradient id={`spark-${marketKey}`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={color} stopOpacity={0.3} />
                    <stop offset="100%" stopColor={color} stopOpacity={0} />
                  </linearGradient>
                </defs>
                <Area type="monotone" dataKey="price" stroke={color} strokeWidth={1.5} fill={`url(#spark-${marketKey})`} />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>
    </button>
  );
}

function Stat({ label, value, tone }: { label: string; value: string; tone?: string }) {
  return (
    <div className="rounded-xl bg-naturebag p-3">
      <div className="text-[11px] text-muted-foreground">{label}</div>
      <div className={`mt-0.5 text-base font-bold ${tone ?? "text-foreground"}`}>{value}</div>
    </div>
  );
}
