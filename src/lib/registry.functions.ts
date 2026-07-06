import { createServerFn } from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";

// Public anon client — the registry is intentionally public, like a real
// carbon registry. Projects are publicly readable under RLS.
function publicClient() {
  return createClient(
    process.env.SUPABASE_URL!,
    process.env.SUPABASE_PUBLISHABLE_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
}

export type RegistryEntry = {
  id: string;
  name: string;
  ecosystem: string;
  areaHa: number;
  co2eTon: number;
  creditsIssued: number;
  region: string | null;
  country: string | null;
  certificateNo: string;
  standard: "verra_vcs" | "gold_standard";
  standardLabel: string;
  issuedAt: string | null;
};

export type RegistryData = {
  entries: RegistryEntry[];
  totalProjects: number;
  totalCo2e: number;
  totalCredits: number;
};

/** Derive the standard from the certificate number prefix (GS-… / VCS-…). */
function standardFromCert(cert: string): { key: "verra_vcs" | "gold_standard"; label: string } {
  return cert.toUpperCase().startsWith("GS")
    ? { key: "gold_standard", label: "Gold Standard" }
    : { key: "verra_vcs", label: "Verra VCS" };
}

export const getCertificateRegistry = createServerFn({ method: "GET" }).handler(
  async (): Promise<RegistryData> => {
    const supa = publicClient();

    const { data: projects } = await supa
      .from("projects")
      .select("id, name, ecosystem, area_ha, co2e_ton, region, country, certificate_no, updated_at, created_at")
      .eq("status", "verified")
      .not("certificate_no", "is", null)
      .order("updated_at", { ascending: false })
      .limit(500);

    const list = projects ?? [];
    if (list.length === 0)
      return { entries: [], totalProjects: 0, totalCo2e: 0, totalCredits: 0 };

    // credits issued per project
    const ids = list.map((p: any) => p.id);
    const { data: credits } = await supa
      .from("carbon_credits")
      .select("project_id, volume_cct")
      .in("project_id", ids);
    const creditMap = new Map<string, number>();
    for (const c of credits ?? [])
      creditMap.set(c.project_id, (creditMap.get(c.project_id) ?? 0) + Number(c.volume_cct ?? 0));

    const entries: RegistryEntry[] = list.map((p: any) => {
      const std = standardFromCert(p.certificate_no);
      const co2e = Number(p.co2e_ton ?? 0);
      return {
        id: p.id,
        name: p.name,
        ecosystem: p.ecosystem,
        areaHa: Number(p.area_ha ?? 0),
        co2eTon: co2e,
        creditsIssued: creditMap.get(p.id) ?? Math.round(co2e),
        region: p.region,
        country: p.country,
        certificateNo: p.certificate_no,
        standard: std.key,
        standardLabel: std.label,
        issuedAt: p.updated_at ?? p.created_at ?? null,
      };
    });

    return {
      entries,
      totalProjects: entries.length,
      totalCo2e: entries.reduce((s, e) => s + e.co2eTon, 0),
      totalCredits: entries.reduce((s, e) => s + e.creditsIssued, 0),
    };
  },
);
