import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { getPublicRetirements } from "@/lib/retirements.functions";
import { SiteNav, SiteFooter } from "@/components/landing/site-chrome";
import { FileCheck2, Leaf, Search, Globe2 } from "lucide-react";
import { useMemo, useState } from "react";

export const Route = createFileRoute("/registry")({
  head: () => ({
    meta: [
      { title: "Public Retirement Registry — CarbonMaps" },
      { name: "description", content: "Transparent public registry of retired carbon credits. Every retirement is recorded and verifiable." },
      { property: "og:title", content: "Public Retirement Registry — CarbonMaps" },
      { property: "og:description", content: "Transparent public registry of retired carbon credits. Every retirement is recorded and verifiable." },
    ],
  }),
  component: RegistryPage,
});

function RegistryPage() {
  const fetcher = useServerFn(getPublicRetirements);
  const { data, isLoading, error } = useQuery({
    queryKey: ["public-retirements"],
    queryFn: () => fetcher(),
  });
  const [query, setQuery] = useState("");

  const totals = useMemo(() => {
    const rows = data ?? [];
    return {
      count: rows.length,
      cct: rows.reduce((s, r) => s + Number(r.volume_cct), 0),
      co2: rows.reduce((s, r) => s + Number(r.volume_cct), 0),
    };
  }, [data]);

  const filtered = useMemo(() => {
    if (!query.trim()) return data ?? [];
    const q = query.toLowerCase();
    return (data ?? []).filter((r) => {
      const p = r.projects as { name?: string | null; region?: string | null; country?: string | null } | null;
      return (
        r.certificate_no.toLowerCase().includes(q) ||
        (p?.name ?? "").toLowerCase().includes(q) ||
        (p?.country ?? "").toLowerCase().includes(q)
      );
    });
  }, [data, query]);

  return (
    <div className="min-h-screen bg-naturebag">
      <SiteNav />
      <header className="border-b border-border bg-white">
        <div className="mx-auto max-w-7xl px-6 py-16 text-center">
          <span className="inline-flex items-center gap-2 rounded-full bg-emerald-100 px-4 py-1.5 text-sm font-semibold text-forest">
            <Globe2 className="size-4" /> Public transparency
          </span>
          <h1 className="mt-4 text-4xl font-extrabold tracking-tight text-foreground">Retirement Registry</h1>
          <p className="mx-auto mt-3 max-w-2xl text-muted-foreground">
            Every retired carbon credit is permanently recorded here. No credit can be retired twice.
          </p>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-6 py-12">
        <div className="mb-8 grid gap-4 sm:grid-cols-3">
          <StatCard label="Total retirements" value={totals.count.toLocaleString()} icon={<FileCheck2 className="size-5 text-forest" />} />
          <StatCard label="Credits retired" value={`${totals.cct.toLocaleString()} CCT`} icon={<Leaf className="size-5 text-forest" />} />
          <StatCard label="CO₂e offset claimed" value={`${totals.co2.toLocaleString()} t`} icon={<Leaf className="size-5 text-sky" />} />
        </div>

        <div className="mb-6">
          <div className="relative max-w-md">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by certificate, project, or country…"
              className="w-full rounded-xl border border-border bg-white py-2.5 pl-10 pr-4 text-sm font-medium outline-none focus:border-forest"
            />
          </div>
        </div>

        {isLoading ? (
          <div className="rounded-2xl border border-border bg-white p-12 text-center text-sm text-muted-foreground">Loading registry…</div>
        ) : error ? (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-700">{error instanceof Error ? error.message : "Failed to load registry"}</div>
        ) : filtered.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border bg-white p-12 text-center text-muted-foreground">
            {query.trim() ? "No retirements match your search." : "No public retirements recorded yet."}
          </div>
        ) : (
          <div className="overflow-hidden rounded-2xl border border-border bg-white">
            <table className="w-full text-sm">
              <thead className="bg-naturebag text-left text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                <tr>
                  <th className="px-4 py-3">Certificate</th>
                  <th className="px-4 py-3">Project</th>
                  <th className="px-4 py-3">Location</th>
                  <th className="px-4 py-3">Volume</th>
                  <th className="px-4 py-3">Date</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((r) => {
                  const p = (r.projects as Array<{ name: string; region: string | null; country: string | null }>)[0] ?? null;
                  return (
                    <tr key={r.id} className="border-t border-border">
                      <td className="px-4 py-3">
                        <Link to="/retirement/$certNo" params={{ certNo: r.certificate_no }} className="font-mono font-semibold text-forest hover:underline">
                          {r.certificate_no}
                        </Link>
                      </td>
                      <td className="px-4 py-3 font-medium text-foreground">{p?.name ?? "—"}</td>
                      <td className="px-4 py-3 text-muted-foreground">{[p?.region, p?.country].filter(Boolean).join(", ") || "—"}</td>
                      <td className="px-4 py-3 font-medium">{Number(r.volume_cct).toLocaleString()} CCT</td>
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

function StatCard({ label, value, icon }: { label: string; value: string; icon: React.ReactNode }) {
  return (
    <div className="flex items-center gap-4 rounded-2xl border border-border bg-white p-5">
      <span className="rounded-xl bg-emerald-50 p-2.5">{icon}</span>
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{label}</p>
        <p className="mt-1 text-xl font-bold text-foreground">{value}</p>
      </div>
    </div>
  );
}
