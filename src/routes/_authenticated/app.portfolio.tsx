import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { getMyPurchases } from "@/lib/purchases.functions";
import { SiteNav, SiteFooter } from "@/components/landing/site-chrome";
import { ArrowUpRight, Leaf } from "lucide-react";

export const Route = createFileRoute("/_authenticated/app/portfolio")({
  head: () => ({
    meta: [{ title: "My Portfolio — CarbonMaps" }],
  }),
  component: PortfolioPage,
});

function PortfolioPage() {
  const fetcher = useServerFn(getMyPurchases);
  const { data, isLoading, error } = useQuery({
    queryKey: ["my-purchases"],
    queryFn: () => fetcher(),
  });

  const totals = (data ?? []).reduce(
    (acc, t) => {
      acc.cct += Number(t.volume_cct);
      acc.matic += Number(t.total_matic);
      return acc;
    },
    { cct: 0, matic: 0 },
  );

  return (
    <div className="min-h-screen bg-naturebag">
      <SiteNav />
      <main className="mx-auto max-w-5xl px-6 py-10">
        <header className="mb-8">
          <h1 className="text-3xl font-bold tracking-tight text-foreground">My Portfolio</h1>
          <p className="mt-1 text-muted-foreground">Carbon credits you've purchased on CarbonMaps.</p>
        </header>

        <div className="mb-6 grid gap-4 sm:grid-cols-3">
          <KPI label="Total credits owned" value={`${totals.cct.toLocaleString()} CCT`} icon={<Leaf className="size-5 text-forest" />} />
          <KPI label="Total spent" value={`${totals.matic.toLocaleString()} MATIC`} />
          <KPI label="CO₂e offset" value={`${totals.cct.toLocaleString()} t`} />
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
            <p className="text-foreground font-semibold">No purchases yet</p>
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
                  <th className="px-4 py-3">Price</th>
                  <th className="px-4 py-3">Total</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Tx</th>
                </tr>
              </thead>
              <tbody>
                {(data ?? []).map((t) => {
                  const proj = t.projects as { id: string; name: string; cover_emoji: string | null; region: string | null; country: string | null } | null;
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
                      <td className="px-4 py-3 text-muted-foreground">{Number(t.unit_price_matic)} MATIC</td>
                      <td className="px-4 py-3 font-bold text-forest">{Number(t.total_matic)} MATIC</td>
                      <td className="px-4 py-3 text-muted-foreground">{new Date(t.created_at).toLocaleString()}</td>
                      <td className="px-4 py-3">
                        <a href={`https://polygonscan.com/tx/${t.tx_hash}`} target="_blank" rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 font-mono text-xs text-sky hover:underline">
                          {t.tx_hash.slice(0, 8)}…<ArrowUpRight className="size-3" />
                        </a>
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