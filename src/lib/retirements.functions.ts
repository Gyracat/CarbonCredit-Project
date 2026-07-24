import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";

const retireSchema = z.object({
  transactionId: z.string().uuid(),
  volume: z.number().positive().max(1_000_000),
  reason: z.string().trim().min(2).max(500),
  beneficiaryName: z.string().trim().max(120).optional().default(""),
});

export const retireCredits = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => retireSchema.parse(input))
  .handler(async ({ data, context }) => {
    const { supabase } = context;
    const { data: rows, error } = await supabase.rpc("retire_credit", {
      p_transaction_id: data.transactionId,
      p_volume: data.volume,
      p_reason: data.reason,
      p_beneficiary: data.beneficiaryName || undefined,
    });
    if (error) {
      console.error("[Retirement] retire_credit error:", error);
      const msg = error.message ?? "";
      if (msg.includes("Not enough") || msg.includes("active credits")) {
        throw new Error("Not enough active credits to retire");
      }
      if (msg.includes("Not your")) throw new Error("You can only retire your own credits");
      if (msg.includes("Transaction not found")) throw new Error("Transaction not found");
      if (msg.includes("Reason is required")) throw new Error("Please provide a reason for retirement");
      throw new Error("Unable to retire credits. Please try again.");
    }
    const tx = Array.isArray(rows) ? rows[0] : rows;
    return tx;
  });

export const getMyRetirements = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;
    const { data, error } = await supabase
      .from("retirements")
      .select(
        `id, certificate_no, volume_cct, reason, beneficiary_name, created_at,
         projects:project_id ( id, name, ecosystem, cover_emoji, region, country ),
         carbon_credits:credit_id ( standard )`,
      )
      .eq("buyer_id", userId)
      .order("created_at", { ascending: false });
    if (error) {
      console.error("[Retirement] fetch error:", error);
      throw new Error("Unable to load your retirements. Please try again.");
    }
    return data ?? [];
  });

export const getRetirementByCert = createServerFn({ method: "GET" })
  .inputValidator((data: { certificateNo: string }) => data)
  .handler(async ({ data }) => {
    const { certificateNo } = data;
    const { createClient } = await import("@supabase/supabase-js");
    const supa = createClient(
      process.env.SUPABASE_URL!,
      process.env.SUPABASE_PUBLISHABLE_KEY!,
      { auth: { storage: undefined, persistSession: false, autoRefreshToken: false } },
    );
    const { data: row, error } = await supa
      .from("retirements")
      .select(
        `id, certificate_no, volume_cct, reason, beneficiary_name, created_at,
         projects:project_id ( id, name, ecosystem, cover_emoji, region, country ),
         carbon_credits:credit_id ( standard )`,
      )
      .eq("certificate_no", certificateNo)
      .maybeSingle();
    if (error) {
      console.error("[Retirement] cert lookup error:", error);
      throw new Error("Unable to load retirement certificate.");
    }
    return row;
  });

export const getPublicRetirements = createServerFn({ method: "GET" }).handler(async () => {
  const { createClient } = await import("@supabase/supabase-js");
  const supa = createClient(
    process.env.SUPABASE_URL!,
    process.env.SUPABASE_PUBLISHABLE_KEY!,
    { auth: { storage: undefined, persistSession: false, autoRefreshToken: false } },
  );
  const { data, error } = await supa
    .from("retirements")
    .select(
      `id, certificate_no, volume_cct, reason, beneficiary_name, created_at,
       projects:project_id ( id, name, ecosystem, region, country )`,
    )
    .order("created_at", { ascending: false })
    .limit(500);
  if (error) {
    console.error("[Retirement] public registry error:", error);
    throw new Error("Unable to load retirement registry.");
  }
  return data ?? [];
});
