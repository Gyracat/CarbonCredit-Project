import { createServerFn } from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";

function publicClient() {
  return createClient<Database>(
    process.env.SUPABASE_URL!,
    process.env.SUPABASE_PUBLISHABLE_KEY!,
    { auth: { storage: undefined, persistSession: false, autoRefreshToken: false } },
  );
}

export type MarketplaceListing = {
  credit_id: string;
  project_id: string;
  project_name: string;
  ecosystem: string;
  area_ha: number;
  region: string | null;
  country: string | null;
  cover_emoji: string | null;
  banner_color: string | null;
  status: string;
  disaster_status: string;
  remaining_cct: number;
  price_matic: number;
  credit_status: string;
  certificate_no: string | null;
  standard: string | null;
};

export const getMarketplaceListings = createServerFn({ method: "GET" }).handler(async () => {
  const supa = publicClient();
  const { data, error } = await supa
    .from("carbon_credits")
    .select(
      `id, remaining_cct, price_matic, status, certificate_no, standard,
       projects:project_id ( id, name, ecosystem, area_ha, region, country, cover_emoji, banner_color, status, disaster_status )`,
    )
    .eq("listed", true)
    .order("created_at", { ascending: false });
  if (error) {
    console.error("[Marketplace] listings error:", error);
    throw new Error("Unable to load marketplace listings. Please try again.");
  }
  const rows: MarketplaceListing[] = (data ?? [])
    .filter((r) => r.projects)
    .map((r) => {
      const p = r.projects as NonNullable<typeof r.projects>;
      return {
        credit_id: r.id,
        project_id: p.id,
        project_name: p.name,
        ecosystem: p.ecosystem,
        area_ha: Number(p.area_ha),
        region: p.region,
        country: p.country,
        cover_emoji: p.cover_emoji,
        banner_color: p.banner_color,
        status: p.status,
        disaster_status: p.disaster_status,
        remaining_cct: Number(r.remaining_cct),
        price_matic: Number(r.price_matic),
        credit_status: r.status,
        certificate_no: r.certificate_no,
        standard: r.standard,
      };
    });
  return rows;
});

export const getProjectDetail = createServerFn({ method: "GET" })
  .inputValidator((data: { projectId: string }) => data)
  .handler(async ({ data }) => {
    const supa = publicClient();
    const { data: project, error } = await supa
      .from("projects")
      .select("*")
      .eq("id", data.projectId)
      .maybeSingle();
    if (error) {
      console.error("[Marketplace] project detail error:", error);
      throw new Error("Unable to load this project. Please try again.");
    }
    if (!project) return null;
    const { data: credits } = await supa
      .from("carbon_credits")
      .select("*")
      .eq("project_id", data.projectId)
      .eq("listed", true);
    return { project, credits: credits ?? [] };
  });

export type ProjectGeoPoint = {
  id: string;
  name: string;
  ecosystem: string;
  lat: number;
  lng: number;
  carbon_ton: number;
  area_ha: number;
  status: string;
};

export const getProjectGeoPoints = createServerFn({ method: "GET" }).handler(async () => {
  const supa = publicClient();
  const { data, error } = await supa
    .from("projects")
    .select("id, name, ecosystem, lat, lng, carbon_ton, area_ha, status")
    .not("lat", "is", null)
    .not("lng", "is", null);
  if (error) {
    console.error("[Marketplace] geopoints error:", error);
    throw new Error("Unable to load map data. Please try again.");
  }
  return (data ?? [])
    .filter((p) => p.lat !== null && p.lng !== null)
    .map<ProjectGeoPoint>((p) => ({
      id: p.id,
      name: p.name,
      ecosystem: String(p.ecosystem),
      lat: Number(p.lat),
      lng: Number(p.lng),
      carbon_ton: Number(p.carbon_ton ?? 0),
      area_ha: Number(p.area_ha ?? 0),
      status: String(p.status),
    }));
});