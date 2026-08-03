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
import { TrendingUp, TrendingDown, Activity, ArrowUpRight } from "lucide-react";
import { SiteNav, SiteFooter } from "@/components/landing/site-chrome";
import {
  getCarbonPriceHistory,
  CARBON_TOKENS,
  type CarbonPriceHistory,
  type TokenKey,
} from "@/lib/carbon-price.functions";

export const Route = createFileRoute("/market")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Carbon Market — CarbonMaps" },
      { name: "description", content: "Live on-chain carbon price terminal — real tokenized carbon prices and history." },
    ],
  }),
  component: MarketPage,
});

const TF = [
  { d: 30, label: "1M" },
  { d: 90, label: "3M" },
  { d: 365, label: "1Y" },
];

function fmtPrice(n: number) {
  if (n >= 1) return `$${n.toFixed(2)}`;
  return `$${n.toPrecision(3)}`;
}
function fmtDate(t: number) {
  return new Date(t).toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

function useToken(token: TokenKey, days: number) {
  const fetcher = useServerFn(getCarbonPriceHistory);
  return useQuery<CarbonPriceHistory>({
    queryKey: ["carbon-price", token, days],
    queryFn: () => fetcher({ data: { token, days } }),
    staleTime: 15 * 60 * 1000,
  });
}

function MarketPage() {
  const [days, setDays] = useState(90);
  const [selected, setSelected] = useState<TokenKey>("mco2");

  const mco2 = useToken("mco2", days);
  const bct = useToken("bct", days);
  const klima = useToken("klima", days);
  const byKey: Record<TokenKey, ReturnType<typeof useToken>> = {
    mco2,
    bct,
    klima,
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
              <Activity className="size-7 text-sky" /> Carbon Market
            </h1>
            <p className="mt-1 text-muted-foreground">
              Live on-chain carbon price terminal — real tokenized-carbon assets settled on Polygon.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-100 px-3 py-1 text-xs font-semibold text-sky-700">
            <span className="relative flex size-2">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-sky-400 opacity-75" />
              <span className="relative inline-flex size-2 rounded-full bg-sky-500" />
            </span>
            Live · CoinGecko
          </span>
        </header>

        {/* ticker row */}
        <div className="mb-6 grid gap-4 sm:grid-cols-3">
          {(Object.keys(CARBON_TOKENS) as TokenKey[]).map((k) => (
            <TokenTicker
              key={k}
              tokenKey={k}
              q={byKey[k]}
              selected={selected === k}
              onClick={() => setSelected(k)}
            />
          ))}
        </div>

        {/* main chart panel */}
        <section className="rounded-2xl border border-border bg-white p-6">
          <div className="mb-4 flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="text-sm text-muted-foreground">
                {active?.name} · <span className="font-mono">{active?.label}/USD</span>
              </div>
              <div className="mt-1 flex items-baseline gap-3">
                <span className="text-3xl font-extrabold text-foreground">
                  {active?.current != null ? fmtPrice(active.current) : "—"}
                </span>
                {active?.changePct != null && (
                  <span
                    className={`inline-flex items-center gap-1 text-sm font-semibold ${up ? "text-forest" : "text-red-600"}`}
                  >
                    {up ? <TrendingUp className="size-4" /> : <TrendingDown className="size-4" />}
                    {up ? "+" : ""}
                    {active.changePct.toFixed(1)}% · {TF.find((t) => t.d === days)?.label}
                  </span>
                )}
              </div>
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
                  <XAxis
                    dataKey="t"
                    tickFormatter={fmtDate}
                    tick={{ fontSize: 11, fill: "#94a3b8" }}
                    minTickGap={48}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    dataKey="price"
                    domain={["auto", "auto"]}
                    tick={{ fontSize: 11, fill: "#94a3b8" }}
                    tickFormatter={(v) => fmtPrice(Number(v))}
                    width={60}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    formatter={(v: any) => [fmtPrice(Number(v)), "Price"]}
                    labelFormatter={(t: any) => new Date(Number(t)).toLocaleDateString()}
                    contentStyle={{ borderRadius: 12, border: "1px solid #e2e8f0", fontSize: 12 }}
                  />
                  <Area type="monotone" dataKey="price" stroke={accent} strokeWidth={2} fill="url(#mkt)" />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
                Price data unavailable right now — try again shortly.
              </div>
            )}
          </div>

          {/* stats */}
          {active && active.series.length > 0 && (
            <div className="mt-5 grid grid-cols-2 gap-3 border-t border-border pt-5 sm:grid-cols-4">
              <Stat label="Current" value={active.current != null ? fmtPrice(active.current) : "—"} />
              <Stat label={`${TF.find((t) => t.d === days)?.label} change`} value={active.changePct != null ? `${active.changePct >= 0 ? "+" : ""}${active.changePct.toFixed(1)}%` : "—"} tone={up ? "text-forest" : "text-red-600"} />
              <Stat label="Period high" value={hi != null ? fmtPrice(hi) : "—"} />
              <Stat label="Period low" value={lo != null ? fmtPrice(lo) : "—"} />
            </div>
          )}
        </section>

        <p className="mt-4 text-center text-[11px] text-muted-foreground">
          Real tokenized-carbon prices (MCO2 · BCT · KLIMA) via CoinGecko · indicative, not investment advice.
        </p>
      </main>
      <SiteFooter />
    </div>
  );
}

function TokenTicker({
  tokenKey,
  q,
  selected,
  onClick,
}: {
  tokenKey: TokenKey;
  q: ReturnType<typeof useToken>;
  selected: boolean;
  onClick: () => void;
}) {
  const meta = CARBON_TOKENS[tokenKey];
  const d = q.data;
  const up = (d?.changePct ?? 0) >= 0;
  const color = up ? "#1E4620" : "#DC2626";

  return (
    <button
      onClick={onClick}
      className={`rounded-2xl border bg-white p-4 text-left transition ${
        selected ? "border-forest shadow-md ring-1 ring-forest/20" : "border-border hover:border-forest/40"
      }`}
    >
      <div className="flex items-center justify-between">
        <div>
          <div className="font-bold text-foreground">{meta.label}</div>
          <div className="text-[11px] text-muted-foreground">{meta.name}</div>
        </div>
        {selected && <ArrowUpRight className="size-4 text-forest" />}
      </div>

      <div className="mt-2 flex items-end justify-between gap-2">
        <div>
          <div className="text-xl font-extrabold text-foreground">
            {q.isLoading ? "…" : d?.current != null ? fmtPrice(d.current) : "—"}
          </div>
          {d?.changePct != null && (
            <div className={`text-xs font-semibold ${up ? "text-forest" : "text-red-600"}`}>
              {up ? "▲" : "▼"} {Math.abs(d.changePct).toFixed(1)}%
            </div>
          )}
        </div>
        {/* sparkline */}
        <div className="h-10 w-24">
          {d && d.series.length > 1 && (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={d.series} margin={{ top: 2, right: 0, bottom: 0, left: 0 }}>
                <defs>
                  <linearGradient id={`spark-${tokenKey}`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={color} stopOpacity={0.3} />
                    <stop offset="100%" stopColor={color} stopOpacity={0} />
                  </linearGradient>
                </defs>
                <Area type="monotone" dataKey="price" stroke={color} strokeWidth={1.5} fill={`url(#spark-${tokenKey})`} />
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
