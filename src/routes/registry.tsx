import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { BadgeCheck, Search, ShieldCheck, Leaf, Globe2, ArrowUpRight, ScrollText } from "lucide-react";
import { SiteNav, SiteFooter } from "@/components/landing/site-chrome";
import { getCertificateRegistry, type RegistryData, type RegistryEntry } from "@/lib/registry.functions";

export const Route = createFileRoute("/registry")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Certificate Registry — CarbonMaps" },
      {
        name: "description",
        content:
          "Public registry of independently verified, standard-certified carbon projects on CarbonMaps.",
      },
    ],
  }),
  component: RegistryPage,
});

const ECO_EMOJI: Record<string, string> = {
  forest: "🌲",
  mangrove: "🌿",
  seaweed: "🪸",
  peatland: "🟫",
};

function fmt(n: number) {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(2)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(0)}K`;
  return n.toLocaleString(undefined, { maximumFractionDigits: 0 });
}

function RegistryPage() {
  const fetcher = useServerFn(getCertificateRegistry);
  const { data, isLoading } = useQuery<RegistryData>({
    queryKey: ["cert-registry"],
    queryFn: () => fetcher(),
  });

  const [q, setQ] = useState("");
  const [std, setStd] = useState<"all" | "verra_vcs" | "gold_standard">("all");
  const [eco, setEco] = useState<"all" | string>("all");

  const filtered = useMemo(() => {
    const entries = data?.entries ?? [];
    const term = q.trim().toLowerCase();
    return entries.filter((e) => {
      if (std !== "all" && e.standard !== std) return false;
      if (eco !== "all" && e.ecosystem !== eco) return false;
      if (term && !e.name.toLowerCase().includes(term) && !e.certificateNo.toLowerCase().includes(term))
        return false;
      return true;
    });
  }, [data, q, std, eco]);

  return (
    <div className="min-h-screen bg-naturebag">
      <SiteNav />

      {/* header band */}
      <section className="relative overflow-hidden border-b border-border bg-forest text-white">
        <div className="absolute inset-0 bg-[radial-gradient(rgba(255,255,255,.16)_1px,transparent_1px)] [background-size:18px_18px] opacity-25" />
        <div className="relative mx-auto max-w-6xl px-6 py-12">
          <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold ring-1 ring-white/20">
            <ScrollText className="size-4" /> Public Registry
          </span>
          <h1 className="mt-3 text-3xl font-bold tracking-tight lg:text-4xl">
            Certificate Registry
          </h1>
          <p className="mt-1 max-w-2xl text-emerald-50/80">
            Every project below has been measured, independently verified, and certified against an
            internationally recognized carbon standard. Certificates are public and permanent.
          </p>

          <div className="mt-6 grid max-w-2xl grid-cols-3 gap-3">
            <HeadStat icon={<BadgeCheck className="size-4" />} value={isLoading ? "…" : `${data?.totalProjects ?? 0}`} label="Certified projects" />
            <HeadStat icon={<Leaf className="size-4" />} value={isLoading ? "…" : fmt(data?.totalCo2e ?? 0)} label="t CO₂e certified" />
            <HeadStat icon={<ShieldCheck className="size-4" />} value={isLoading ? "…" : fmt(data?.totalCredits ?? 0)} label="CCT issued" />
          </div>
        </div>
      </section>

      <main className="mx-auto max-w-6xl px-6 py-8">
        {/* controls */}
        <div className="mb-5 flex flex-wrap items-center gap-3">
          <div className="flex flex-1 items-center gap-2 rounded-xl border border-border bg-white px-3 py-2">
            <Search className="size-4 text-muted-foreground" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search project or certificate no…"
              className="w-full bg-transparent text-sm outline-none"
            />
          </div>
          <select
            value={std}
            onChange={(e) => setStd(e.target.value as any)}
            className="rounded-xl border border-border bg-white px-3 py-2 text-sm outline-none"
          >
            <option value="all">All standards</option>
            <option value="verra_vcs">Verra VCS</option>
            <option value="gold_standard">Gold Standard</option>
          </select>
          <select
            value={eco}
            onChange={(e) => setEco(e.target.value)}
            className="rounded-xl border border-border bg-white px-3 py-2 text-sm outline-none"
          >
            <option value="all">All ecosystems</option>
            <option value="forest">Forest</option>
            <option value="mangrove">Mangrove</option>
            <option value="seaweed">Seaweed</option>
            <option value="peatland">Peatland</option>
          </select>
        </div>

        {isLoading ? (
          <div className="space-y-2">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="h-16 animate-pulse rounded-xl bg-white" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border bg-white p-12 text-center">
            <BadgeCheck className="mx-auto size-8 text-forest" />
            <p className="mt-3 font-semibold text-foreground">No certificates yet</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Once projects are approved by an independent verifier, they appear here.
            </p>
          </div>
        ) : (
          <>
            {/* table header (desktop) */}
            <div className="hidden grid-cols-12 gap-3 px-4 pb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground md:grid">
              <div className="col-span-4">Project</div>
              <div className="col-span-2">Standard</div>
              <div className="col-span-2 text-right">CO₂e</div>
              <div className="col-span-2 text-right">Credits</div>
              <div className="col-span-2 text-right">Certificate</div>
            </div>
            <div className="space-y-2">
              {filtered.map((e) => (
                <RegistryRow key={e.id} e={e} />
              ))}
            </div>
          </>
        )}

        <p className="mt-6 text-center text-xs text-muted-foreground">
          Certificates are issued only after independent verification · 1 CCT = 1 t CO₂e
        </p>
      </main>
      <SiteFooter />
    </div>
  );
}

function RegistryRow({ e }: { e: RegistryEntry }) {
  const gold = e.standard === "gold_standard";
  return (
    <Link
      to="/certificate/$certNo"
      params={{ certNo: e.certificateNo }}
      className="grid grid-cols-2 gap-3 rounded-xl border border-border bg-white p-4 transition hover:border-forest/40 hover:shadow-md md:grid-cols-12 md:items-center"
    >
      <div className="md:col-span-4">
        <div className="flex items-center gap-2">
          <span className="text-lg">{ECO_EMOJI[e.ecosystem] ?? "🌍"}</span>
          <div className="min-w-0">
            <div className="truncate font-semibold text-foreground">{e.name}</div>
            <div className="truncate text-xs text-muted-foreground">
              <span className="capitalize">{e.ecosystem}</span> · {fmt(e.areaHa)} ha
              {(e.region || e.country) && ` · ${[e.region, e.country].filter(Boolean).join(", ")}`}
            </div>
          </div>
        </div>
      </div>

      <div className="md:col-span-2">
        <span
          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${
            gold ? "bg-amber-100 text-amber-700" : "bg-emerald-100 text-forest"
          }`}
        >
          <BadgeCheck className="size-3.5" /> {e.standardLabel}
        </span>
      </div>

      <div className="text-right text-sm font-medium text-foreground md:col-span-2">
        {fmt(e.co2eTon)} <span className="text-xs text-muted-foreground">t</span>
      </div>

      <div className="text-right text-sm font-medium text-emerald-600 md:col-span-2">
        {fmt(e.creditsIssued)} <span className="text-xs text-muted-foreground">CCT</span>
      </div>

      <div className="col-span-2 flex items-center justify-end gap-1 md:col-span-2">
        <span className="font-mono text-xs text-forest">{e.certificateNo}</span>
        <ArrowUpRight className="size-4 text-muted-foreground" />
      </div>
    </Link>
  );
}

function HeadStat({ icon, value, label }: { icon: React.ReactNode; value: string; label: string }) {
  return (
    <div className="rounded-xl bg-white/10 p-3 backdrop-blur">
      <div className="flex items-center gap-1.5 text-emerald-100">{icon}</div>
      <div className="mt-1 text-2xl font-extrabold">{value}</div>
      <div className="text-[11px] text-emerald-50/70">{label}</div>
    </div>
  );
}
