// Server-only Carbonmark (sandbox) helpers. The API key never leaves the server.
export const CARBONMARK_BASE_URL = "https://v19.api.carbonmark.com";

function apiKey(): string {
  const k = process.env["CARBONMARK_API_KEY"];
  if (!k) throw new Error("Carbonmark is not configured.");
  return k;
}

async function authedFetch(path: string, init?: RequestInit) {
  const res = await fetch(`${CARBONMARK_BASE_URL}${path}`, {
    ...init,
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey()}`,
      ...(init?.headers ?? {}),
    },
  });
  const text = await res.text();
  let body: any = null;
  try {
    body = text ? JSON.parse(text) : null;
  } catch {
    body = null;
  }
  if (!res.ok) {
    const msg = body?.error || body?.message || `Carbonmark request failed (${res.status})`;
    throw new Error(String(msg));
  }
  return body;
}

export type CmListing = {
  sourceId: string;
  pricePerTonne: number;
  supply: number;
  minFill: number;
  vintage: number | null;
};

/** PUBLIC endpoint — no key needed. Returns the cheapest usable listing first. */
export async function fetchProjectListings(projectKey: string): Promise<CmListing[]> {
  const res = await fetch(
    `${CARBONMARK_BASE_URL}/prices?projectsIds=${encodeURIComponent(projectKey)}`,
    { headers: { Accept: "application/json" } },
  );
  if (!res.ok) return [];
  const arr = await res.json();
  if (!Array.isArray(arr)) return [];
  return arr
    .map((x: any) => ({
      sourceId: String(x.sourceId ?? ""),
      pricePerTonne: Number(x.purchasePrice ?? x.baseUnitPrice ?? 0),
      supply: Number(x.supply ?? 0),
      minFill: Number(x.minFillAmount ?? 0.001),
      vintage: x?.listing?.creditId?.vintage != null ? Number(x.listing.creditId.vintage) : null,
    }))
    .filter((l: CmListing) => l.sourceId && l.pricePerTonne > 0 && l.supply > 0)
    .sort((a: CmListing, b: CmListing) => a.pricePerTonne - b.pricePerTonne);
}

export async function createQuote(sourceId: string, tonnes: number) {
  return authedFetch("/quotes", {
    method: "POST",
    body: JSON.stringify({ asset_price_source_id: sourceId, quantity_tonnes: String(tonnes) }),
  });
}

export async function createOrder(input: {
  quoteUuid: string;
  beneficiaryName?: string;
  retirementMessage?: string;
}) {
  return authedFetch("/orders", {
    method: "POST",
    body: JSON.stringify({
      quote_uuid: input.quoteUuid,
      beneficiary_name: input.beneficiaryName || "CarbonMaps user",
      retirement_message: input.retirementMessage || "Retired via CarbonMaps",
    }),
  });
}

/** Orders are looked up by the quote uuid from the orders list. */
export async function findOrderByQuote(quoteUuid: string) {
  const list = await authedFetch("/orders");
  if (!Array.isArray(list)) return null;
  return list.find((o: any) => o?.quote?.uuid === quoteUuid) ?? null;
}

export function normalizeOrder(o: any) {
  if (!o) return null;
  return {
    status: String(o.status ?? "PENDING"),
    tonnes: Number(o?.quote?.quantity_tonnes ?? 0),
    costUsd: Number(o?.quote?.cost_usdc ?? 0),
    transactionHash: o.transaction_hash ?? null,
    explorerUrl: o.on_chain_explorer_url ?? null,
    beneficiaryName: o.beneficiary_name ?? null,
    beneficiaryAddress: o.beneficiary_address ?? null,
    retirementMessage: o.retirement_message ?? null,
    retirementIndex: o.retirement_index ?? null,
    completedAt: o.completed_at ?? null,
  };
}
