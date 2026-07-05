import { createServerFn } from "@tanstack/react-start";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { z } from "zod";

// `verifications` is not in the generated Database types yet.
type AnyAdmin = { from: (t: string) => any };

export type Certificate = {
  certificateNo: string;
  standard: "verra_vcs" | "gold_standard";
  standardLabel: string;
  projectName: string;
  ecosystem: string;
  areaHa: number;
  carbonTon: number;
  co2eTon: number;
  creditsIssued: number;
  region: string | null;
  country: string | null;
  verifierName: string;
  issuedAt: string | null;
  checksPassed: number;
  checksTotal: number;
};

/**
 * Public certificate lookup. Uses the service-role client to read across
 * RLS-protected tables, but returns ONLY curated, shareable fields — so a
 * certificate URL can be shown to anyone (investors, judges) safely.
 */
export const getCertificate = createServerFn({ method: "POST" })
  .inputValidator((i: unknown) => z.object({ certNo: z.string().min(3).max(40) }).parse(i))
  .handler(async ({ data }): Promise<Certificate | null> => {
    const admin = supabaseAdmin as unknown as AnyAdmin;

    const { data: v } = await admin
      .from("verifications")
      .select("id, project_id, standard, status, verifier_id, decided_at, checklist, certificate_no")
      .eq("certificate_no", data.certNo)
      .eq("status", "approved")
      .maybeSingle();
    if (!v) return null;

    const [{ data: project }, { data: verifier }, { data: credit }] = await Promise.all([
      supabaseAdmin
        .from("projects")
        .select("name, ecosystem, area_ha, carbon_ton, co2e_ton, region, country")
        .eq("id", v.project_id)
        .maybeSingle(),
      supabaseAdmin.from("profiles").select("full_name, org").eq("id", v.verifier_id).maybeSingle(),
      admin.from("carbon_credits").select("volume_cct").eq("project_id", v.project_id).maybeSingle(),
    ]);
    if (!project) return null;

    const checklist = Array.isArray(v.checklist) ? v.checklist : [];
    const checksPassed = checklist.filter((c: any) => c?.passed).length;

    return {
      certificateNo: v.certificate_no,
      standard: v.standard,
      standardLabel: v.standard === "gold_standard" ? "Gold Standard" : "Verra VCS",
      projectName: project.name,
      ecosystem: project.ecosystem,
      areaHa: Number(project.area_ha ?? 0),
      carbonTon: Number(project.carbon_ton ?? 0),
      co2eTon: Number(project.co2e_ton ?? 0),
      creditsIssued: Number(credit?.volume_cct ?? Math.round(Number(project.co2e_ton ?? 0))),
      region: project.region,
      country: project.country,
      verifierName: verifier?.full_name || verifier?.org || "Accredited Verifier",
      issuedAt: v.decided_at,
      checksPassed,
      checksTotal: checklist.length || 5,
    };
  });
