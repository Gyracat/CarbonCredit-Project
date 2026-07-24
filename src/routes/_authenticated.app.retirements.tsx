import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { getMyRetirements } from "@/lib/retirements.functions";
import { SiteNav, SiteFooter } from "@/components/landing/site-chrome";
import { Leaf, FileCheck2, ArrowLeft } from "lucide-react";

export const Route = createFileRoute("/_authenticated/app/retirements")({
  head: () => ({ meta: [{ title: "My Retirements — CarbonMaps" }] }),
  component: MyRetirementsPage,
});

function MyRetirementsPage() {
  const fetcher = useServerFn(getMyRetirements);
  const { data, isLoading, error } = useQuery({
    queryKey: ["my-retirements"],
    queryFn: () => fetcher(),
  });

  const totals = (data ?? []).reduce(
    (acc, r) => {
      acc.cct += Number(r.volume_cct);
      acc.co2 += Number(r.volume_cct);
      return acc;
    },
    { cct: 0, co2: 0 },
  );

  return (
    <div className="min-h-screen bg-naturebag">
      <SiteNav />
      <main className="mx-auto max-w-5xl px-6 py-10">
        <header className="mb-8">
          <Link to="/app/portfolio" className="mb-3 inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-forest">
            <ArrowLeft className="size-4" /> Back to portfolio
          </Link>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">My Retirements</h1>
          <p className="mt-1 text-muted-foreground">Credits you have permanently retired to claim a verified CO₂ offset.</p>
        </header>

        <div className="mb-6 grid gap-4 sm:grid-cols-3">
          <KPI label="Total retired" value={`${totals.cct.toLocaleString()} CCT`} icon={<Leaf className="size-5 text-forest" />} />
          <KPI label="CO₂e offset claimed" value={`${totals.co2.toLocaleString()} t`} />
          <KPI label="Certificates" value={`${(data ?? []).length}`} />
        </div>

        {isLoading ? (
          <div className="rounded-2xl border border-border bg-white p-12 text-center text-sm text-muted-foreground">
            Loading retirements…
          </div>
        ) : error ? (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-700">
            {error instanceof Error ? error.message : "Failed to load retirements"}
          </div>
        ) : (data ?? []).length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border bg-white p-12 text-center">
            <p className="font-semibold text-foreground">No retirements yet</p>
            <p className="mt-1 text-sm text-muted-foreground">Retire credits from your portfolio to claim your CO₂ offset.</p>
            <Link to="/app/portfolio" className="mt-4 inline-block rounded-xl bg-forest px-5 py-2.5 text-sm font-semibold text-white hover:bg-forest-deep">
              Go to portfolio
            </Link>
          </div>
        ) : (
          <div className="overflow-hidden rounded-2xl border border-border bg-white">
            <table className="w-full text-sm">
              <thead className="bg-naturebag text-left text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                <tr>
                  <th className="px-4 py-3">Certificate</th>
                  <th className="px-4 py-3">Project</th>
                  <th className="px-4 py-3">Volume</th>
                  <th className="px-4 py-3">Beneficiary</th>
                  <th className="px-4 py-3">Date</th>
                </tr>
              </thead>
              <tbody>
                {(data ?? []).map((r) => {
                  const proj = r.projects as { id: string; name: string; cover_emoji: string | null; region: string | null; country: string | null } | null;
                  return (
                    <tr key={r.id} className="border-t border-border">
                      <td className="px-4 py-3">
                        <Link to="/retirement/$certNo" params={{ certNo: r.certificate_no }} className="inline-flex items-center gap-1.5 font-mono font-semibold text-forest hover:underline">
                          <FileCheck2 className="size-4" /> {r.certificate_no}
                        </Link>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <span className="text-2xl">{proj?.cover_emoji ?? "🌲"}</span>
                          <div>
                            <p className="font-semibold text-foreground">{proj?.name ?? "Project"}</p>
                            <p className="text-xs text-muted-foreground">{[proj?.region, proj?.country].filter(Boolean).join(", ")}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 font-medium">{Number(r.volume_cct).toLocaleString()} CCT</td>
                      <td className="px-4 py-3 text-muted-foreground">{r.beneficiary_name || "—"}</td>
                      <td className="px-4 py-3 text-muted-foreground">{new Date(r.created_at ?? "").toLocaleDateString()}</td>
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
