import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { CARBONMARK_BASE_URL } from "./carbonmark.server";

export type LiveListing = {
  key: string;
  name: string;
  country: string | null;
  category: string | null;
  vintage: string | null;
  priceUsd: number | null;
  hasSupply: boolean;
  url: string;
};

/**
 * Real carbon-project listings from Carbonmark (sandbox, public read — no key).
 * Fails soft to [] so the marketplace never breaks.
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
      p.set("category", data.category || "Forestry");
      if (data.country) p.set("country", data.country);
      if (data.search) p.set("search", data.search);

      const res = await fetch(`${CARBONMARK_BASE_URL}/carbonProjects?${p.toString()}`, {
        headers: { Accept: "application/json" },
      });
      if (!res.ok) return [];
      const json = await res.json();
      const arr: any[] = Array.isArray(json) ? json : Array.isArray(json?.items) ? json.items : [];

      return arr
        .map((x: any) => {
          const key = String(x.key ?? x.projectID ?? "");
          const price = Number(x.price ?? x.lowestPrice ?? 0);
          const vintage = Array.isArray(x.vintages) && x.vintages.length ? String(x.vintages[0]) : null;
          return {
            key,
            name: String(x.name ?? x.projectID ?? "Carbon project"),
            country: x.country ?? null,
            category:
              x.category ??
              (Array.isArray(x.methodologies) && x.methodologies[0]?.category) ??
              null,
            vintage,
            priceUsd: Number.isFinite(price) && price > 0 ? price : null,
            hasSupply: Boolean(x.hasSupply),
            url: key ? `https://www.carbonmark.com/projects/${key}` : "https://www.carbonmark.com/",
          };
        })
        .filter((l) => l.key)
        .sort((a, b) => Number(b.hasSupply) - Number(a.hasSupply))
        .slice(0, 24);
    } catch {
      return [];
    }
  });
