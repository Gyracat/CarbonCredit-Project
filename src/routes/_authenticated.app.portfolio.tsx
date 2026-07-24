import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { getMyPurchases } from "@/lib/purchases.functions";
import { retireCredits } from "@/lib/retirements.functions";
import { SiteNav, SiteFooter } from "@/components/landing/site-chrome";
import { Leaf, Receipt, X, FileCheck2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/app/portfolio")({
  head: () => ({
    meta: [{ title: "My Portfolio — CarbonMaps" }],
  }),
  component: PortfolioPage,
});

type Transaction = {
  id: string;
  volume_cct: number;
  unit_price_matic: number;
  total_matic: number;
  tx_hash: string;
  created_at: string;
  retired_volume: number | null;
  projects: { id: string; name: string; cover_emoji: string | null; region: string | null; country: string | null } | null;
  carbon_credits: { certificate_no: string | null; standard: string | null } | null;
};

function PortfolioPage() {
  const fetcher = useServerFn(getMyPurchases);
  const { data, isLoading, error } = useQuery({
    queryKey: ["my-purchases"],
    queryFn: () => fetcher(),
  });

  const totals = (data ?? []).reduce(
    (acc, t) => {
      acc.cct += Number(t.volume_cct);
      acc.usd += Number(t.total_matic);
      acc.retired += Number(t.retired_volume ?? 0);
      return acc;
    },
    { cct: 0, usd: 0, retired: 0 },
  );
  const active = totals.cct - totals.retired;

  return (
    <div className="min-h-screen bg-naturebag">
      <SiteNav />
      <main className="mx-auto max-w-5xl px-6 py-10">
        <header className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-foreground">My Portfolio</h1>
            <p className="mt-1 text-muted-foreground">Carbon credits you've purchased on CarbonMaps.</p>
          </div>
          <div className="flex gap-2">
            <Link to="/app/retirements" className="inline-flex items-center gap-2 rounded-xl border border-border bg-white px-4 py-2 text-sm font-semibold text-foreground transition hover:bg-naturebag">
              <FileCheck2 className="size-4" /> My Retirements
            </Link>
          </div>
        </header>

        <div className="mb-6 grid gap-4 sm:grid-cols-4">
          <KPI label="Total credits" value={`${totals.cct.toLocaleString()} CCT`} icon={<Leaf className="size-5 text-forest" />} />
          <KPI label="Active credits" value={`${active.toLocaleString()} CCT`} />
          <KPI label="Retired" value={`${totals.retired.toLocaleString()} CCT`} />
          <KPI label="Total spent" value={`$${totals.usd.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`} />
        </div>

        {isLoading ? (
          <div className="rounded-2xl border border-border bg-white p-12 text-center text-sm text-muted-foreground">
            Loading purchases…
          </div>
        ) : error ? (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-700">
            {error instanceof Error ? error.message : "Failed to load purchases"}
          </div>
        ) : (data ?? []).length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border bg-white p-12 text-center">
            <p className="font-semibold text-foreground">No purchases yet</p>
            <p className="mt-1 text-sm text-muted-foreground">Browse the marketplace to get started.</p>
            <Link to="/marketplace" className="mt-4 inline-block rounded-xl bg-forest px-5 py-2.5 text-sm font-semibold text-white hover:bg-forest-deep">
              Go to marketplace
            </Link>
          </div>
        ) : (
          <div className="overflow-hidden rounded-2xl border border-border bg-white">
            <table className="w-full text-sm">
              <thead className="bg-naturebag text-left text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                <tr>
                  <th className="px-4 py-3">Project</th>
                  <th className="px-4 py-3">Volume</th>
                  <th className="px-4 py-3">Active</th>
                  <th className="px-4 py-3">Total</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Receipt</th>
                  <th className="px-4 py-3">Action</th>
                </tr>
              </thead>
              <tbody>
                {(data as Transaction[]).map((t) => {
                  const proj = t.projects ?? null;
                  const activeVolume = Number(t.volume_cct) - Number(t.retired_volume ?? 0);
                  return (
                    <tr key={t.id} className="border-t border-border">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <span className="text-2xl">{proj?.cover_emoji ?? "🌲"}</span>
                          <div>
                            <p className="font-semibold text-foreground">{proj?.name ?? "Project"}</p>
                            <p className="text-xs text-muted-foreground">{[proj?.region, proj?.country].filter(Boolean).join(", ")}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 font-medium">{Number(t.volume_cct).toLocaleString()} CCT</td>
                      <td className="px-4 py-3 text-muted-foreground">{activeVolume.toLocaleString()} CCT</td>
                      <td className="px-4 py-3 font-bold text-forest">${Number(t.total_matic).toFixed(2)}</td>
                      <td className="px-4 py-3 text-muted-foreground">{new Date(t.created_at).toLocaleString()}</td>
                      <td className="px-4 py-3">
                        <span className="inline-flex items-center gap-1 font-mono text-xs text-muted-foreground">
                          <Receipt className="size-3" /> #{t.tx_hash.slice(2, 10).toUpperCase()}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <RetireButton transaction={t} available={activeVolume} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </main>
      <SiteFooter />
    </div>
  );
}

function KPI({ label, value, icon }: { label: string; value: string; icon?: React.ReactNode }) {
  return (
    <div className="flex items-start gap-3 rounded-2xl border border-border bg-white p-5">
      {icon && <span className="rounded-xl bg-emerald-50 p-2.5">{icon}</span>}
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{label}</p>
        <p className="mt-1 text-2xl font-bold text-foreground">{value}</p>
      </div>
    </div>
  );
}

function RetireButton({ transaction, available }: { transaction: Transaction; available: number }) {
  const [open, setOpen] = useState(false);
  const [volume, setVolume] = useState(available);
  const [reason, setReason] = useState("");
  const [beneficiary, setBeneficiary] = useState("");
  const [loading, setLoading] = useState(false);
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const doRetire = useServerFn(retireCredits);

  if (available <= 0) {
    return <span className="text-xs text-muted-foreground">Fully retired</span>;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (volume <= 0 || volume > available) {
      toast.error("Invalid retirement volume");
      return;
    }
    if (!reason.trim()) {
      toast.error("Please provide a reason");
      return;
    }
    setLoading(true);
    try {
      const result = await doRetire({
        data: {
          transactionId: transaction.id,
          volume,
          reason,
          beneficiaryName: beneficiary,
        },
      });
      toast.success(`Retired ${volume} CCT — certificate ${result.certificate_no}`);
      await queryClient.invalidateQueries({ queryKey: ["my-purchases"] });
      await queryClient.invalidateQueries({ queryKey: ["my-retirements"] });
      setOpen(false);
      navigate({ to: "/app/retirements" });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Unable to retire credits");
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-1.5 rounded-lg bg-forest px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-forest-deep"
      >
        <FileCheck2 className="size-3.5" /> Retire
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-bold text-foreground">Retire credits</h3>
              <button onClick={() => setOpen(false)} className="rounded-full p-1 hover:bg-naturebag">
                <X className="size-5 text-muted-foreground" />
              </button>
            </div>
            <p className="mb-4 text-sm text-muted-foreground">
              Retiring permanently removes these credits from circulation. You will receive a verifiable certificate.
            </p>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="mb-1 block text-xs font-semibold text-muted-foreground">Volume to retire</label>
                <input
                  type="number"
                  min={0.01}
                  max={available}
                  step={0.01}
                  value={volume}
                  onChange={(e) => setVolume(Number(e.target.value))}
                  className="w-full rounded-xl border border-border px-3 py-2 text-sm outline-none focus:border-forest"
                  required
                />
                <p className="mt-1 text-xs text-muted-foreground">Available: {available.toLocaleString()} CCT</p>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-muted-foreground">Retirement reason</label>
                <textarea
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="e.g., Offset for our 2026 business travel"
                  className="w-full rounded-xl border border-border px-3 py-2 text-sm outline-none focus:border-forest"
                  rows={3}
                  required
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-muted-foreground">Beneficiary name (optional)</label>
                <input
                  value={beneficiary}
                  onChange={(e) => setBeneficiary(e.target.value)}
                  placeholder="Company or individual"
                  className="w-full rounded-xl border border-border px-3 py-2 text-sm outline-none focus:border-forest"
                />
              </div>
              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="flex-1 rounded-xl border border-border py-2.5 text-sm font-semibold transition hover:bg-naturebag"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="flex-1 rounded-xl bg-forest py-2.5 text-sm font-semibold text-white transition hover:bg-forest-deep disabled:opacity-50"
                >
                  {loading ? "Retiring…" : "Confirm retirement"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
