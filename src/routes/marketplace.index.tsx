import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { getMarketplaceListings, type MarketplaceListing } from "@/lib/marketplace.functions";
import { SiteNav, SiteFooter } from "@/components/landing/site-chrome";
import { LiveCarbonMarket } from "@/components/live-carbon-market";
import { CheckCircle2, Lock, Filter } from "lucide-react";

const listingsQuery = queryOptions({
  queryKey: ["marketplace", "listings"],
  queryFn: () => getMarketplaceListings(),
});

export const Route = createFileRoute("/marketplace/")({
  head: () => ({
    meta: [
      { title: "Marketplace — CarbonMaps" },
      { name: "description", content: "Browse verified carbon credit listings backed by satellite-monitored land projects." },
      { property: "og:title", content: "Marketplace — CarbonMaps" },
      { property: "og:description", content: "Browse verified carbon credit listings backed by satellite-monitored land projects." },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(listingsQuery),
  component: MarketplacePage,
  errorComponent: ({ error }) => (
    <div className="p-12 text-center text-sm text-muted-foreground">{error.message}</div>
  ),
  notFoundComponent: () => <div className="p-12 text-center">Not found</div>,
});

function MarketplacePage() {
  const { data: listings } = useSuspenseQuery(listingsQuery);
  const [eco, setEco] = useState<string>("all");
  const [status, setStatus] = useState<string>("all");
  const [sort, setSort] = useState<string>("recent");

  const filtered = useMemo(() => {
    let rows = [...listings];
    if (eco !== "all") rows = rows.filter((r) => r.ecosystem === eco);
    if (status === "available") rows = rows.filter((r) => r.credit_status === "available" && r.status !== "paused");
    if (status === "paused") rows = rows.filter((r) => r.status === "paused" || r.credit_status === "locked");
    if (sort === "price-asc") rows.sort((a, b) => a.price_matic - b.price_matic);
    if (sort === "price-desc") rows.sort((a, b) => b.price_matic - a.price_matic);
    if (sort === "volume") rows.sort((a, b) => b.remaining_cct - a.remaining_cct);
    return rows;
  }, [listings, eco, status, sort]);

  return (
    <div className="min-h-screen bg-naturebag">
      <SiteNav />
      <main className="mx-auto max-w-7xl px-6 py-12">
        <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-foreground">Carbon Credits Marketplace</h1>
            <p className="mt-1 text-muted-foreground">
              {listings.length} verified projects · pay with card or Apple Pay · transactions on Lovable Cloud
            </p>
          </div>
          <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-forest">
            Live data
          </span>
        </header>

        <div className="mb-8 grid grid-cols-1 gap-3 rounded-2xl border border-border bg-white p-4 sm:grid-cols-3">
          <Select label="Ecosystem" value={eco} onChange={setEco} options={[
            { value: "all", label: "All ecosystems" },
            { value: "mangrove", label: "Mangrove" },
            { value: "seaweed", label: "Seaweed" },
            { value: "forest", label: "Forest" },
            { value: "peatland", label: "Peatland" },
          ]} />
          <Select label="Status" value={status} onChange={setStatus} options={[
            { value: "all", label: "All listings" },
            { value: "available", label: "Available" },
            { value: "paused", label: "Paused / locked" },
          ]} />
          <Select label="Sort by" value={sort} onChange={setSort} options={[
            { value: "recent", label: "Most recent" },
            { value: "price-asc", label: "Price: low → high" },
            { value: "price-desc", label: "Price: high → low" },
            { value: "volume", label: "Largest volume" },
          ]} />
        </div>

        {filtered.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border bg-white p-12 text-center text-muted-foreground">
            <Filter className="mx-auto mb-3 size-6" /> No listings match these filters.
          </div>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((l) => <ListingCard key={l.credit_id} l={l} />)}
          </div>
        )}

        <LiveCarbonMarket />
      </main>
      <SiteFooter />
    </div>
  );
}

function Select({ label, value, onChange, options }: {
  label: string; value: string; onChange: (v: string) => void;
  options: { value: string; label: string }[];
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-semibold uppercase tracking-wider text-muted-foreground">{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-xl border border-border bg-white px-3 py-2.5 text-sm font-medium outline-none focus:border-forest"
      >
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </label>
  );
}

function ListingCard({ l }: { l: MarketplaceListing }) {
  const paused = l.status === "paused" || l.credit_status === "locked";
  return (
    <Link
      to="/marketplace/$projectId"
      params={{ projectId: l.project_id }}
      className={`group relative overflow-hidden rounded-2xl border border-border bg-white shadow-sm transition ${paused ? "opacity-75" : "hover:-translate-y-0.5 hover:shadow-md"}`}
    >
      <div className={`relative flex h-44 items-center justify-center ${l.banner_color ?? "bg-emerald-800"} text-white`}>
        <span className={`absolute left-4 top-4 inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-bold ${paused ? "bg-alert" : "bg-emerald-brand"} text-white`}>
          {paused ? <><Lock className="size-3" /> Paused</> : <><CheckCircle2 className="size-3" /> Verified</>}
        </span>
        <span className="text-5xl drop-shadow">{l.cover_emoji ?? "🌲"}</span>
      </div>
      <div className="space-y-3 p-5">
        <div>
          <h3 className={`font-bold ${paused ? "text-muted-foreground line-through" : "text-foreground"}`}>{l.project_name}</h3>
          <p className="text-xs text-muted-foreground">{[l.region, l.country].filter(Boolean).join(", ")}</p>
        </div>
        <div className="flex items-center justify-between rounded-xl bg-naturebag p-3 text-sm">
          <span className="text-muted-foreground capitalize">{l.ecosystem} · {l.area_ha.toLocaleString()} Ha</span>
          <span className="font-bold text-forest">{l.remaining_cct.toLocaleString()} CCT</span>
        </div>
        <div className="flex items-end justify-between pt-1">
          <div>
            <span className="block text-xs text-muted-foreground">Price / CCT</span>
            <span className="text-lg font-extrabold text-foreground">${Number(l.price_matic).toFixed(2)} <span className="text-sm font-medium text-muted-foreground">USD</span></span>
          </div>
          <span className={`rounded-xl px-3 py-2 text-xs font-semibold ${paused ? "bg-gray-200 text-muted-foreground" : "bg-forest text-white group-hover:bg-forest-deep"}`}>
            {paused ? "Trading locked" : "View & buy →"}
          </span>
        </div>
      </div>
    </Link>
  );
}