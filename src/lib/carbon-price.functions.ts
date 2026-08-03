import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

export const CARBON_MARKETS = {
  eu: {
    label: "EUA",
    name: "EU ETS",
    jurisdiction: "European Union",
    countries: "EU member states",
    currency: "EUR",
    frequency: "Delayed market",
    source: "Demo adapter",
    basePrice: 72.4,
    volatility: 0.045,
  },
  uk: {
    label: "UKA",
    name: "UK ETS",
    jurisdiction: "United Kingdom",
    countries: "United Kingdom",
    currency: "GBP",
    frequency: "Delayed market",
    source: "Demo adapter",
    basePrice: 46.8,
    volatility: 0.052,
  },
  china: {
    label: "CEA",
    name: "China National ETS",
    jurisdiction: "China",
    countries: "China",
    currency: "CNY",
    frequency: "Daily close",
    source: "Demo adapter",
    basePrice: 98.2,
    volatility: 0.025,
  },
  korea: {
    label: "KAU",
    name: "Korea ETS",
    jurisdiction: "South Korea",
    countries: "South Korea",
    currency: "KRW",
    frequency: "Daily close",
    source: "Demo adapter",
    basePrice: 10850,
    volatility: 0.05,
  },
  nz: {
    label: "NZU",
    name: "New Zealand ETS",
    jurisdiction: "New Zealand",
    countries: "New Zealand",
    currency: "NZD",
    frequency: "Daily indicative",
    source: "Demo adapter",
    basePrice: 58.5,
    volatility: 0.035,
  },
  thailand: {
    label: "T-VER",
    name: "Thailand Voluntary Market",
    jurisdiction: "Thailand",
    countries: "Thailand",
    currency: "THB",
    frequency: "Latest transaction",
    source: "Demo adapter",
    basePrice: 128,
    volatility: 0.065,
  },
} as const;

export type MarketKey = keyof typeof CARBON_MARKETS;
export type PricePoint = { t: number; price: number };

export type CarbonPriceHistory = {
  market: MarketKey;
  label: string;
  name: string;
  jurisdiction: string;
  countries: string;
  currency: string;
  frequency: string;
  source: string;
  days: number;
  series: PricePoint[];
  current: number | null;
  changePct: number | null;
  updatedAt: number;
  isDemo: boolean;
};

const schema = z.object({
  market: z.enum(["eu", "uk", "china", "korea", "nz", "thailand"]).optional().default("eu"),
  days: z.number().int().min(1).max(365).optional().default(90),
});

function hashSeed(text: string) {
  let hash = 2166136261;
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function pseudoRandom(seed: number) {
  let x = seed || 123456789;
  return () => {
    x ^= x << 13;
    x ^= x >>> 17;
    x ^= x << 5;
    return (x >>> 0) / 4294967296;
  };
}

function buildDemoSeries(market: MarketKey, days: number): PricePoint[] {
  const meta = CARBON_MARKETS[market];
  const now = Date.now();
  const pointCount = Math.min(140, Math.max(30, days));
  const interval = (days * 24 * 60 * 60 * 1000) / Math.max(1, pointCount - 1);
  const random = pseudoRandom(hashSeed(`${market}:${days}:carbonmaps`));
  const trend = market === "eu" || market === "nz" ? 0.0007 : market === "thailand" ? 0.0012 : -0.00015;

  let value = meta.basePrice * (0.92 + random() * 0.12);
  const points: PricePoint[] = [];

  for (let i = 0; i < pointCount; i += 1) {
    const cycle = Math.sin(i / 7) * meta.volatility * 0.35;
    const shock = (random() - 0.5) * meta.volatility;
    value = Math.max(meta.basePrice * 0.55, value * (1 + trend + cycle * 0.08 + shock * 0.22));
    points.push({
      t: Math.round(now - (pointCount - 1 - i) * interval),
      price: Number(value.toFixed(meta.basePrice >= 1000 ? 0 : 2)),
    });
  }

  return points;
}

export const getCarbonPriceHistory = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => schema.parse(input ?? {}))
  .handler(async ({ data }): Promise<CarbonPriceHistory> => {
    const meta = CARBON_MARKETS[data.market];
    const series = buildDemoSeries(data.market, data.days);
    const first = series[0]?.price ?? null;
    const current = series[series.length - 1]?.price ?? null;
    const changePct = first && current && first > 0 ? ((current - first) / first) * 100 : null;

    return {
      market: data.market,
      label: meta.label,
      name: meta.name,
      jurisdiction: meta.jurisdiction,
      countries: meta.countries,
      currency: meta.currency,
      frequency: meta.frequency,
      source: meta.source,
      days: data.days,
      series,
      current,
      changePct,
      updatedAt: Date.now(),
      isDemo: true,
    };
  });
