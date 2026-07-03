import { createServerFn } from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";

/**
 * Public Supabase client (anon key). Donations are intentionally open to
 * guests so participation is frictionless. `donations` is not yet in the
 * generated Database types, so we use an untyped client here.
 */
function publicClient() {
  return createClient(
    process.env.SUPABASE_URL!,
    process.env.SUPABASE_PUBLISHABLE_KEY!,
    { auth: { storage: undefined, persistSession: false, autoRefreshToken: false } },
  );
}

function fakeTxHash(): string {
  const hex = "0123456789abcdef";
  let h = "0x";
  for (let i = 0; i < 64; i++) h += hex[Math.floor(Math.random() * 16)];
  return h;
}

export type DonationRow = {
  id: string;
  donor_name: string;
  amount_usd: number;
  message: string | null;
  anonymous: boolean;
  tier: string | null;
  created_at: string;
};

export type DonationData = {
  totalRaised: number;
  donorCount: number;
  recent: DonationRow[];
  top: DonationRow[];
};

const donateSchema = z.object({
  amount: z.number().positive().max(1_000_000),
  name: z.string().trim().max(80).optional().default(""),
  email: z.string().email().max(120).optional().or(z.literal("")).default(""),
  message: z.string().trim().max(280).optional().default(""),
  anonymous: z.boolean().optional().default(false),
  tier: z.string().max(40).optional().default("Custom"),
});

/** Record a (simulated) donation. Returns the created row + fake tx hash. */
export const submitDonation = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => donateSchema.parse(input))
  .handler(async ({ data }) => {
    const supa = publicClient();
    const displayName = data.anonymous
      ? "Anonymous Guardian"
      : data.name.trim() || "Anonymous Guardian";
    const txHash = fakeTxHash();

    const { data: row, error } = await supa
      .from("donations")
      .insert({
        donor_name: displayName,
        email: data.email || null,
        amount_usd: data.amount,
        message: data.message || null,
        anonymous: data.anonymous,
        tier: data.tier,
        tx_hash: txHash,
      })
      .select("id, donor_name, amount_usd, message, anonymous, tier, created_at")
      .single();

    if (error) {
      console.error("[Donation] insert error:", error);
      throw new Error("Unable to record your donation. Please try again.");
    }
    return { donation: row as DonationRow, txHash };
  });

/** Aggregate stats + recent and top donors for the live wall. */
export const getDonationData = createServerFn({ method: "GET" }).handler(
  async (): Promise<DonationData> => {
    const supa = publicClient();
    const { data, error } = await supa
      .from("donations_public")
      .select("id, donor_name, amount_usd, message, anonymous, tier, created_at")
      .order("created_at", { ascending: false })
      .limit(500);

    if (error) {
      console.error("[Donation] fetch error:", error);
      throw new Error("Unable to load donation data. Please try again.");
    }
    const rows = (data ?? []) as DonationRow[];

    const totalRaised = rows.reduce((sum, r) => sum + Number(r.amount_usd), 0);
    const top = [...rows]
      .sort((a, b) => Number(b.amount_usd) - Number(a.amount_usd))
      .slice(0, 8);

    return {
      totalRaised,
      donorCount: rows.length,
      recent: rows.slice(0, 12),
      top,
    };
  },
);
