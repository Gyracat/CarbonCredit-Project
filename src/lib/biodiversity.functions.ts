import { createServerFn } from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";

// Public anon client — projects are publicly readable under RLS.
function publicClient() {
  return createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_PUBLISHABLE_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export type Biodiversity = {
  hasData: boolean;
  occurrences: number;
  speciesRichness: number; // distinct species (capped at 300)
  threatened: number; // IUCN CR + EN + VU record count
  topSpecies: { name: string; count: number }[];
  radiusKm: number;
};

const EMPTY: Biodiversity = {
  hasData: false,
  occurrences: 0,
  speciesRichness: 0,
  threatened: 0,
  topSpecies: [],
  radiusKm: 28,
};

const clampLat = (n: number) => Math.max(-90, Math.min(90, n));
const clampLng = (n: number) => Math.max(-180, Math.min(180, n));

/**
 * Biodiversity co-benefits for a project's area, from the free GBIF
 * occurrence API (no key). One call returns total records, species
 * richness (via scientificName facet) and IUCN-listed records.
 * Docs: https://techdocs.gbif.org/en/openapi/v1/occurrence
 */
export const getBiodiversity = createServerFn({ method: "POST" })
  .inputValidator((i: unknown) => z.object({ projectId: z.string().uuid() }).parse(i))
  .handler(async ({ data }): Promise<Biodiversity> => {
    try {
      const supa = publicClient();
      const { data: project } = await supa
        .from("projects")
        .select("lat, lng")
        .eq("id", data.projectId)
        .maybeSingle();

      const lat = project?.lat;
      const lng = project?.lng;
      if (typeof lat !== "number" || typeof lng !== "number") return EMPTY;

      const d = 0.25; // ~28 km half-box
      const latMin = clampLat(lat - d);
      const latMax = clampLat(lat + d);
      const lngMin = clampLng(lng - d);
      const lngMax = clampLng(lng + d);

      const url =
        `https://api.gbif.org/v1/occurrence/search?hasCoordinate=true&limit=0` +
        `&decimalLatitude=${latMin},${latMax}&decimalLongitude=${lngMin},${lngMax}` +
        `&facet=scientificName&scientificName.facetLimit=300` +
        `&facet=iucnRedListCategory&iucnRedListCategory.facetLimit=10`;

      const res = await fetch(url, { headers: { accept: "application/json" } });
      if (!res.ok) return EMPTY;
      const json: any = await res.json();

      const facets: any[] = Array.isArray(json.facets) ? json.facets : [];
      const sci =
        facets.find((f) => String(f.field).toUpperCase().includes("SCIENTIFIC"))?.counts ?? [];
      const iucn =
        facets.find((f) => String(f.field).toUpperCase().includes("IUCN"))?.counts ?? [];

      const threatened = iucn
        .filter((c: any) => ["CR", "EN", "VU"].includes(String(c.name).toUpperCase()))
        .reduce((s: number, c: any) => s + Number(c.count ?? 0), 0);

      return {
        hasData: Number(json.count ?? 0) > 0,
        occurrences: Number(json.count ?? 0),
        speciesRichness: sci.length,
        threatened,
        topSpecies: sci
          .slice(0, 6)
          .map((c: any) => ({ name: String(c.name), count: Number(c.count ?? 0) })),
        radiusKm: 28,
      };
    } catch {
      return EMPTY;
    }
  });
