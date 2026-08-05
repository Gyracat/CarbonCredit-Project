// Server-only aggregation of live Carbonmark listing prices (public endpoint, no key).
import { CARBONMARK_BASE_URL } from "./carbonmark.server";

export type VcmIndex = {
  lowest: number | null;
  median: number | null;
  highest: number | null;
  average: number | null;
  listings: number;
  supplyTonnes: number;
  updatedAt: number;
};

export async function computeVcmIndex(): Promise<VcmIndex | null> {
  try {
    const res = await fetch(`${CARBONMARK_BASE_URL}/prices`, {
      headers: { Accept: "application/json" },
    });
    if (!res.ok) return null;
    const arr = await res.json();
    if (!Array.isArray(arr)) return null;

    const rows = arr
      .map((x: any) => ({
        price: Number(x?.purchasePrice ?? 0),
        supply: Number(x?.supply ?? 0),
      }))
      .filter((r) => Number.isFinite(r.price) && r.price > 0 && r.supply > 0);

    if (rows.length === 0) return null;

    const prices = rows.map((r) => r.price).sort((a, b) => a - b);
    const mid = Math.floor(prices.length / 2);
    const median =
      prices.length % 2 === 0 ? ((prices[mid - 1] ?? 0) + (prices[mid] ?? 0)) / 2 : (prices[mid] ?? 0);

    return {
      lowest: prices[0] ?? null,
      median,
      highest: prices[prices.length - 1] ?? null,
      average: prices.reduce((s, p) => s + p, 0) / prices.length,
      listings: rows.length,
      supplyTonnes: rows.reduce((s, r) => s + r.supply, 0),
      updatedAt: Date.now(),
    };
  } catch {
    return null;
  }
}
