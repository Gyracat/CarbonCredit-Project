import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

// Carbonmark REST API. Read endpoints (/carbonProjects) are PUBLIC — no key
// needed. The API key is only required for retiring credits (POST /orders).
const CARBONMARK_BASE = "https://api.carbonmark.com";
const CARBONMARK_API_KEY =
  process.env.CARBONMARK_API_KEY || "cm_api_sandbox_bdcb1f9d-a583-4c9c-ac9c-d37f9d4d215e";

export type LiveListing = {
  key: string;
  name: string;
  country: string | null;
  category: string | null;
  vintage: string | null;
  priceUsd: number | null;
  url: string;
};

function parsePrice(x: any): number | null {
  const raw =
    x?.price ??
    x?.lowestPrice ??
    (Array.isArray(x?.prices) && x.prices.length
      ? (x.prices[0].singleUnitPrice ?? x.prices[0].price ?? x.prices[0].unitPrice)
      : null);
  const n = Number(raw);
  return Number.isFinite(n) && n > 0 ? n : null;
}

/**
 * Real carbon-project listings from Carbonmark (live voluntary market).
 * Public read; fails soft to [] so the marketplace never breaks on demo.
 */
export const getLiveMarketListings = createServerFn({ method: "POST" })
  .inputValidator((i: unknown) =>
    z
      .object({
        category: z.string().optional(),
        country: z.string().optional(),
        search: z.string().optional(),
      })
      .parse(i ?? {}),
  )
  .handler(async ({ data }): Promise<LiveListing[]> => {
    try {
      const p = new URLSearchParams();
      // default to Forestry so we always get on-theme results
      p.set("category", data.category || "Forestry");
      if (data.country) p.set("country", data.country);
      if (data.search) p.set("search", data.search);

      const res = await fetch(`${CARBONMARK_BASE}/carbonProjects?${p.toString()}`, {
        headers: {
          Accept: "application/json",
          // harmless on public reads; enables authed endpoints later
          Authorization: `Bearer ${CARBONMARK_API_KEY}`,
        },
      });
      if (!res.ok) return [];
      const arr = await res.json();
      if (!Array.isArray(arr)) return [];

      return arr
        .slice(0, 24)
        .map((x: any) => {
          const key = String(x.key ?? x.projectID ?? "");
          return {
            key,
            name: String(x.name ?? x.projectID ?? "Carbon project"),
            country: x.country ?? null,
            category: x.category ?? x.methodologyCategory ?? null,
            vintage: x.vintage != null ? String(x.vintage) : null,
            priceUsd: parsePrice(x),
            url: key ? `https://www.carbonmark.com/projects/${key}` : "https://www.carbonmark.com/",
          };
        })
        .filter((l) => l.key);
    } catch {
      return [];
    }
  });
