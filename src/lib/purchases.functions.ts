import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";

const buySchema = z.object({
  creditId: z.string().uuid(),
  volume: z.number().positive().max(1_000_000),
  walletAddress: z.string().min(4).max(80),
});

export const buyCredits = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => buySchema.parse(input))
  .handler(async ({ data, context }) => {
    const { supabase } = context;
    // Atomic purchase: RPC locks the credit row, verifies availability,
    // decrements stock, and inserts the transaction in one transaction.
    const { data: rows, error } = await supabase.rpc("buy_credit", {
      p_credit_id: data.creditId,
      p_volume: data.volume,
      p_wallet: data.walletAddress,
    });
    if (error) {
      console.error("[Purchase] buy_credit error:", error);
      const msg = error.message ?? "";
      if (msg.includes("Insufficient")) throw new Error("Not enough credits remaining");
      if (msg.includes("paused")) throw new Error("Project is paused due to a disaster alert");
      if (msg.includes("not available")) throw new Error("This listing is not available");
      if (msg.includes("not found")) throw new Error("Credit listing not found");
      throw new Error("Unable to complete purchase. Please try again.");
    }
    const tx = Array.isArray(rows) ? rows[0] : rows;
    return tx;
  });

export const getMyPurchases = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;
    const { data, error } = await supabase
      .from("transactions")
      .select(
        `id, volume_cct, unit_price_matic, total_matic, tx_hash, created_at, retired_volume,
         projects:project_id ( id, name, ecosystem, cover_emoji, region, country ),
         carbon_credits:credit_id ( certificate_no, standard )`,
      )
      .eq("buyer_id", userId)
      .order("created_at", { ascending: false });
    if (error) {
      console.error("[Purchase] getMyPurchases error:", error);
      throw new Error("Unable to load your purchases. Please try again.");
    }
    return data ?? [];
  });