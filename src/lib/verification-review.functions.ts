import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";

// `verifications` isn't in the generated Database types yet — access it loosely.
// RLS still enforces all independence rules (submitted_by <> auth.uid()).
type AnyClient = { from: (t: string) => any };

export const DEFAULT_CHECKLIST = [
  { key: "area", label: "Measured area is plausible for the site" },
  { key: "ecosystem", label: "Ecosystem is correctly classified" },
  { key: "disaster", label: "No active disaster / integrity anomaly" },
  { key: "evidence", label: "Supporting evidence is sufficient" },
  { key: "methodology", label: "Methodology matches the chosen standard" },
];

function certificateNo(standard: string) {
  const prefix = standard === "gold_standard" ? "GS" : "VCS";
  const year = new Date().getFullYear();
  const rand = Math.random().toString(36).slice(2, 8).toUpperCase();
  return `${prefix}-${year}-${rand}`;
}

/** Roles of the caller, for gating the verifier UI. */
export const getMyRoles = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<string[]> => {
    const { data } = await context.supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", context.userId);
    return (data ?? []).map((r: any) => r.role);
  });

/** Pending queue — RLS guarantees these are never the caller's own projects. */
export const getVerificationQueue = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase } = context;
    const db = supabase as unknown as AnyClient;

    const { data: vers } = await db
      .from("verifications")
      .select("id, project_id, submitted_by, standard, status, submitted_at, evidence_urls")
      .in("status", ["submitted", "under_review"])
      .order("submitted_at", { ascending: true });

    const list = vers ?? [];
    if (list.length === 0) return [];

    const projectIds = [...new Set(list.map((v: any) => v.project_id))] as string[];
    const ownerIds = [...new Set(list.map((v: any) => v.submitted_by))] as string[];
    const [{ data: projects }, { data: owners }] = await Promise.all([
      supabase
        .from("projects")
        .select("id, name, ecosystem, area_ha, carbon_ton, region, country, disaster_status")
        .in("id", projectIds),
      supabase.from("profiles").select("id, full_name, org").in("id", ownerIds),
    ]);
    const pMap = new Map((projects ?? []).map((p: any) => [p.id, p]));
    const oMap = new Map((owners ?? []).map((o: any) => [o.id, o]));

    return list.map((v: any) => ({
      ...v,
      evidenceCount: Array.isArray(v.evidence_urls) ? v.evidence_urls.length : 0,
      project: pMap.get(v.project_id) ?? null,
      submitter: oMap.get(v.submitted_by) ?? null,
    }));
  });

/** Full detail for the review workspace. */
export const getVerificationDetail = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((i: unknown) => z.object({ id: z.string().uuid() }).parse(i))
  .handler(async ({ data, context }) => {
    const { supabase } = context;
    const db = supabase as unknown as AnyClient;

    const { data: v, error } = await db
      .from("verifications")
      .select("*")
      .eq("id", data.id)
      .single();
    if (error || !v) throw new Error("Verification not found");

    const [{ data: project }, { data: submitter }, { count: alertCount }] = await Promise.all([
      supabase.from("projects").select("*").eq("id", v.project_id).single(),
      supabase.from("profiles").select("id, full_name, org, email").eq("id", v.submitted_by).single(),
      supabase
        .from("disaster_alerts")
        .select("id", { count: "exact", head: true })
        .eq("project_id", v.project_id)
        .eq("resolved", false),
    ]);

    return { verification: v, project, submitter, activeAlerts: alertCount ?? 0 };
  });

/** Consultant opens a submission → claim it and move to under_review. */
export const startReview = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((i: unknown) => z.object({ id: z.string().uuid() }).parse(i))
  .handler(async ({ data, context }) => {
    const db = context.supabase as unknown as AnyClient;
    const { data: row } = await db
      .from("verifications")
      .update({ status: "under_review", verifier_id: context.userId })
      .eq("id", data.id)
      .eq("status", "submitted")
      .select("id, status")
      .maybeSingle();
    return row ?? { id: data.id, status: "under_review" };
  });

const decideSchema = z.object({
  verificationId: z.string().uuid(),
  decision: z.enum(["approve", "changes", "reject"]),
  checklist: z
    .array(z.object({ key: z.string(), label: z.string(), passed: z.boolean() }))
    .default([]),
  auditNotes: z.string().max(1000).optional().default(""),
  changeRequest: z.string().max(1000).optional().default(""),
});

export const decideVerification = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((i: unknown) => decideSchema.parse(i))
  .handler(async ({ data, context }): Promise<{ status: string; certificate_no?: string }> => {
    const { supabase, userId } = context;
    const db = supabase as unknown as AnyClient;

    const { data: v, error } = await db
      .from("verifications")
      .select("id, project_id, submitted_by, standard")
      .eq("id", data.verificationId)
      .single();
    if (error || !v) throw new Error("Verification not found");
    if (v.submitted_by === userId) throw new Error("You cannot verify your own project");

    const now = new Date().toISOString();

    if (data.decision === "approve") {
      const cert = certificateNo(v.standard);
      const { error: uErr } = await db
        .from("verifications")
        .update({
          status: "approved",
          verifier_id: userId,
          checklist: data.checklist,
          audit_notes: data.auditNotes || null,
          certificate_no: cert,
          decided_at: now,
        })
        .eq("id", v.id);
      if (uErr) throw new Error(uErr.message);
      await supabase
        .from("projects")
        .update({ status: "verified", certificate_no: cert } as any)
        .eq("id", v.project_id);
      return { status: "approved", certificate_no: cert };
    }

    if (data.decision === "changes") {
      const { error: uErr } = await db
        .from("verifications")
        .update({
          status: "changes_requested",
          verifier_id: userId,
          checklist: data.checklist,
          audit_notes: data.auditNotes || null,
          change_request: data.changeRequest || null,
        })
        .eq("id", v.id);
      if (uErr) throw new Error(uErr.message);
      return { status: "changes_requested" };
    }

    const { error: uErr } = await db
      .from("verifications")
      .update({
        status: "rejected",
        verifier_id: userId,
        checklist: data.checklist,
        audit_notes: data.auditNotes || null,
        decided_at: now,
      })
      .eq("id", v.id);
    if (uErr) throw new Error(uErr.message);
    await supabase.from("projects").update({ status: "rejected" }).eq("id", v.project_id);
    return { status: "rejected" };
  });
