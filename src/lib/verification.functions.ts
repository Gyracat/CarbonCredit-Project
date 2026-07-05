import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";

/**
 * Minimal verification server functions. The `verifications` table is not in
 * the generated Database types yet, so queries use loose typing via a cast.
 */
type AnyClient = { from: (t: string) => any };

export const getMyProjectsWithVerification = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;
    const { data: projects, error } = await supabase
      .from("projects")
      .select("id, name, ecosystem, area_ha, carbon_ton, status, owner_id")
      .eq("owner_id", userId)
      .order("created_at", { ascending: false });
    if (error) {
      console.error("[verifications] list projects failed", error);
      return [];
    }
    const ids = (projects ?? []).map((p) => p.id);
    if (ids.length === 0) return [];
    const { data: vers } = await (supabase as unknown as AnyClient)
      .from("verifications")
      .select("id, project_id, status, standard, change_request, certificate_no, created_at")
      .in("project_id", ids)
      .order("created_at", { ascending: false });
    const byProject = new Map<string, any>();
    for (const v of vers ?? []) if (!byProject.has(v.project_id)) byProject.set(v.project_id, v);
    return (projects ?? []).map((p) => ({ ...p, verification: byProject.get(p.id) ?? null }));
  });

export const submitForVerification = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((i: unknown) =>
    z
      .object({
        projectId: z.string().uuid(),
        standard: z.enum(["verra_vcs", "gold_standard"]),
        evidenceUrls: z.array(z.string().url()).max(16).default([]),
        note: z.string().max(2000).optional().default(""),
      })
      .parse(i),
  )
  .handler(async ({ data, context }) => {
    const { userId } = context;
    const client = context.supabase as unknown as AnyClient;
    const { data: row, error } = await client
      .from("verifications")
      .insert({
        project_id: data.projectId,
        standard: data.standard,
        status: "submitted",
        evidence_urls: data.evidenceUrls,
        note: data.note,
        submitted_by: userId,
      })
      .select("id")
      .single();
    if (error) {
      console.error("[verifications] submit failed", error);
      throw new Error("Unable to submit for verification");
    }
    return { id: row.id };
  });

export const resubmitVerification = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((i: unknown) =>
    z
      .object({
        verificationId: z.string().uuid(),
        evidenceUrls: z.array(z.string().url()).max(16).default([]),
        note: z.string().max(2000).optional().default(""),
      })
      .parse(i),
  )
  .handler(async ({ data, context }) => {
    const client = context.supabase as unknown as AnyClient;
    const { error } = await client
      .from("verifications")
      .update({
        status: "submitted",
        evidence_urls: data.evidenceUrls,
        note: data.note,
        change_request: null,
      })
      .eq("id", data.verificationId);
    if (error) {
      console.error("[verifications] resubmit failed", error);
      throw new Error("Unable to resubmit");
    }
    return { ok: true };
  });