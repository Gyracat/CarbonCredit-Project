import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

// Real on-chain carbon tokens (Polygon / Toucan / Moss ecosystem — the same
// ecosystem Carbonmark settles on). Historical prices from CoinGecko (free).
export const CARBON_TOKENS = {
  mco2: { id: "moss-carbon-credit", label: "MCO2", name: "Moss Carbon Credit" },
  bct: { id: "toucan-protocol-base-carbon-tonne", label: "BCT", name: "Base Carbon Tonne" },
  klima: { id: "klima-dao", label: "KLIMA", name: "KlimaDAO" },
} as const;

export type TokenKey = keyof typeof CARBON_TOKENS;

export type PricePoint = { t: number; price: number };
export type CarbonPriceHistory = {
  token: TokenKey;
  label: string;
  name: string;
  days: number;
  series: PricePoint[];
  current: number | null;
  changePct: number | null;
};

// Optional free CoinGecko demo key (env). Works without it at low volume.
const CG_KEY = process.env.COINGECKO_API_KEY || "";

const schema = z.object({
  token: z.enum(["mco2", "bct", "klima"]).optional().default("mco2"),
  days: z.number().int().min(1).max(365).optional().default(90),
});

export const getCarbonPriceHistory = createServerFn({ method: "POST" })
  .inputValidator((i: unknown) => schema.parse(i ?? {}))
  .handler(async ({ data }): Promise<CarbonPriceHistory> => {
    const meta = CARBON_TOKENS[data.token];
    const empty: CarbonPriceHistory = {
      token: data.token,
      label: meta.label,
      name: meta.name,
      days: data.days,
      series: [],
      current: null,
      changePct: null,
    };
    try {
      const url =
        `https://api.coingecko.com/api/v3/coins/${meta.id}/market_chart` +
        `?vs_currency=usd&days=${data.days}`;
      const res = await fetch(url, {
        headers: {
          Accept: "application/json",
          ...(CG_KEY ? { "x-cg-demo-api-key": CG_KEY } : {}),
        },
      });
      if (!res.ok) return empty;
      const json: any = await res.json();
      const raw: [number, number][] = Array.isArray(json?.prices) ? json.prices : [];
      if (raw.length === 0) return empty;

      // Downsample to ~120 points max for a clean chart
      const step = Math.max(1, Math.floor(raw.length / 120));
      const series: PricePoint[] = raw
        .filter((_, i) => i % step === 0)
        .map(([t, price]) => ({ t, price: Number(price) }))
        .filter((p) => Number.isFinite(p.price));

      const first = series[0]?.price ?? null;
      const current = series[series.length - 1]?.price ?? null;
      const changePct =
        first && current && first > 0 ? ((current - first) / first) * 100 : null;

      return { ...empty, series, current, changePct };
    } catch {
      return empty;
    }
  });
