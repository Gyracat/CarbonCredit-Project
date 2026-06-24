import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";

function fakeTxHash(): string {
  const hex = "0123456789abcdef";
  let h = "0x";
  for (let i = 0; i < 64; i++) h += hex[Math.floor(Math.random() * 16)];
  return h;
}

const buySchema = z.object({
  creditId: z.string().uuid(),
  volume: z.number().positive().max(1_000_000),
  walletAddress: z.string().min(4).max(80),
});

export const buyCredits = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => buySchema.parse(input))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;

    // Load credit + project + verify it's available
    const { data: credit, error: cErr } = await supabase
      .from("carbon_credits")
      .select("id, project_id, remaining_cct, price_matic, status, listed, projects:project_id(owner_id, status)")
      .eq("id", data.creditId)
      .maybeSingle();
    if (cErr) throw new Error(cErr.message);
    if (!credit) throw new Error("Credit listing not found");
    if (!credit.listed || credit.status !== "available") throw new Error("This listing is not available");
    const project = credit.projects as { owner_id: string | null; status: string } | null;
    if (project?.status === "paused") throw new Error("Project is paused due to a disaster alert");
    if (Number(credit.remaining_cct) < data.volume) throw new Error("Not enough credits remaining");

    const unit = Number(credit.price_matic);
    const total = +(unit * data.volume).toFixed(4);
    const txHash = fakeTxHash();

    // Insert transaction
    const { data: tx, error: tErr } = await supabase
      .from("transactions")
      .insert({
        credit_id: credit.id,
        project_id: credit.project_id,
        buyer_id: userId,
        seller_id: project?.owner_id ?? null,
        volume_cct: data.volume,
        unit_price_matic: unit,
        total_matic: total,
        tx_hash: txHash,
        buyer_wallet: data.walletAddress,
      })
      .select("id, tx_hash, total_matic, volume_cct, created_at")
      .single();
    if (tErr) throw new Error(tErr.message);

    // Decrement remaining; mark sold when zero
    const newRemaining = Number(credit.remaining_cct) - data.volume;
    const { error: uErr } = await supabase
      .from("carbon_credits")
      .update({
        remaining_cct: newRemaining,
        status: newRemaining <= 0 ? "sold" : "available",
      })
      .eq("id", credit.id);
    if (uErr) throw new Error(uErr.message);

    return tx;
  });

export const getMyPurchases = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;
    const { data, error } = await supabase
      .from("transactions")
      .select(
        `id, volume_cct, unit_price_matic, total_matic, tx_hash, created_at,
         projects:project_id ( id, name, ecosystem, cover_emoji, region, country ),
         carbon_credits:credit_id ( certificate_no, standard )`,
      )
      .eq("buyer_id", userId)
      .order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    return data ?? [];
  });