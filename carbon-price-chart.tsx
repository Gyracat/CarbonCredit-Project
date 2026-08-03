import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";
import { TrendingUp, TrendingDown, Activity } from "lucide-react";
import {
  getCarbonPriceHistory,
  CARBON_TOKENS,
  type CarbonPriceHistory,
  type TokenKey,
} from "@/lib/carbon-price.functions";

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

/**
 * Live on-chain carbon price index (real tokenized carbon: MCO2 / BCT / KLIMA)
 * with historical chart — a stock-ticker view for the marketplace.
 * Data: CoinGecko (free). Fails soft (hides) if unavailable.
 */
export function CarbonPriceChart() {
  const [token, setToken] = useState<TokenKey>("mco2");
  const [days, setDays] = useState(90);
  const fetcher = useServerFn(getCarbonPriceHistory);

  const { data, isLoading } = useQuery<CarbonPriceHistory>({
    queryKey: ["carbon-price", token, days],
    queryFn: () => fetcher({ data: { token, days } }),
    staleTime: 15 * 60 * 1000,
  });

  // Fail-soft: no data → render nothing.
  if (!isLoading && (!data || data.series.length === 0)) return null;

  const up = (data?.changePct ?? 0) >= 0;
  const accent = up ? "#1E4620" : "#DC2626";

  return (
    <section className="mb-8 rounded-2xl border border-border bg-white p-5">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Activity className="size-4 text-sky" /> On-chain Carbon Price Index
          </div>
          <div className="mt-1 flex items-baseline gap-3">
            <span className="text-2xl font-extrabold text-foreground">
              {data?.current != null ? fmtPrice(data.current) : "—"}
            </span>
            {data?.changePct != null && (
              <span
                className={`inline-flex items-center gap-1 text-sm font-semibold ${up ? "text-forest" : "text-red-600"}`}
              >
                {up ? <TrendingUp className="size-4" /> : <TrendingDown className="size-4" />}
                {up ? "+" : ""}
                {data.changePct.toFixed(1)}%
              </span>
            )}
            <span className="text-xs text-muted-foreground">
              {data?.name} · {TF.find((t) => t.d === days)?.label}
            </span>
          </div>
        </div>

        <div className="flex flex-col items-end gap-2">
          {/* token toggle */}
          <div className="flex gap-1 rounded-lg bg-naturebag p-1">
            {(Object.keys(CARBON_TOKENS) as TokenKey[]).map((k) => (
              <button
                key={k}
                onClick={() => setToken(k)}
                className={`rounded-md px-2.5 py-1 text-xs font-semibold transition ${
                  token === k ? "bg-white text-forest shadow-sm" : "text-muted-foreground"
                }`}
              >
                {CARBON_TOKENS[k].label}
              </button>
            ))}
          </div>
          {/* timeframe toggle */}
          <div className="flex gap-1 rounded-lg bg-naturebag p-1">
            {TF.map((t) => (
              <button
                key={t.d}
                onClick={() => setDays(t.d)}
                className={`rounded-md px-2.5 py-1 text-xs font-semibold transition ${
                  days === t.d ? "bg-white text-forest shadow-sm" : "text-muted-foreground"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="h-56 w-full">
        {isLoading ? (
          <div className="h-full w-full animate-pulse rounded-xl bg-naturebag" />
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data?.series ?? []} margin={{ top: 8, right: 8, bottom: 0, left: 8 }}>
              <defs>
                <linearGradient id="cpx" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={accent} stopOpacity={0.28} />
                  <stop offset="100%" stopColor={accent} stopOpacity={0} />
                </linearGradient>
              </defs>
              <XAxis
                dataKey="t"
                tickFormatter={fmtDate}
                tick={{ fontSize: 11, fill: "#94a3b8" }}
                minTickGap={40}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                dataKey="price"
                domain={["auto", "auto"]}
                tick={{ fontSize: 11, fill: "#94a3b8" }}
                tickFormatter={(v) => fmtPrice(Number(v))}
                width={56}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                formatter={(v: any) => [fmtPrice(Number(v)), "Price"]}
                labelFormatter={(t: any) => new Date(Number(t)).toLocaleDateString()}
                contentStyle={{ borderRadius: 12, border: "1px solid #e2e8f0", fontSize: 12 }}
              />
              <Area
                type="monotone"
                dataKey="price"
                stroke={accent}
                strokeWidth={2}
                fill="url(#cpx)"
              />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>

      <p className="mt-2 text-center text-[11px] text-muted-foreground">
        Real tokenized-carbon price · data: CoinGecko · indicative, not investment advice
      </p>
    </section>
  );
}
