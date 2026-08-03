import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { CountUp } from "@/components/landing/count-up";
import { SiteNav, SiteFooter } from "@/components/landing/site-chrome";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { getActiveFires } from "@/lib/fire-alerts.functions";
import {
  Sprout,
  Map as MapIcon,
  Flame,
  Link as LinkIcon,
  Wind,
  Ruler,
  Search,
  Award,
  Satellite,
  CheckCircle2,
  Lock,
} from "lucide-react";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "CarbonMaps — Decentralized Carbon Credit & Forest Monitoring" },
      { name: "description", content: "Web3 GIS protocol for measuring, verifying and trading carbon credits backed by real-time satellite monitoring." },
      { property: "og:title", content: "CarbonMaps — Decentralized Carbon Credit & Forest Monitoring" },
      { property: "og:description", content: "Web3 GIS protocol for measuring, verifying and trading carbon credits backed by real-time satellite monitoring." },
    ],
  }),
  component: Index,
});

function Index() {
  return (
    <div className="min-h-screen bg-naturebag text-foreground antialiased">
      <SiteNav />
      <Hero />
      <MetricsStrip />
      <Pillars />
      <Ecosystems />
      <Marketplace />
      <HowItWorks />
      <SiteFooter />
    </div>
  );
}

function Hero() {
  return (
    <header id="home" className="relative overflow-hidden bg-[#06140d] text-white">
      <style>{`
        @keyframes chero-pan { from { background-position: 0 0, 0 0 } to { background-position: 44px 44px, 44px 44px } }
        @keyframes chero-spin { to { transform: rotate(360deg) } }
        @keyframes chero-orbit { to { transform: rotate(360deg) } }
        @keyframes chero-float { 0%,100% { transform: translateY(0) } 50% { transform: translateY(-10px) } }
        @keyframes chero-ping { 0% { transform: scale(.85); opacity:.7 } 100% { transform: scale(1.4); opacity:0 } }
        @keyframes chero-shine { to { background-position: 200% center } }
        .chero-grid { background-image: linear-gradient(rgba(16,185,129,.14) 1px, transparent 1px), linear-gradient(90deg, rgba(16,185,129,.14) 1px, transparent 1px); background-size: 44px 44px; animation: chero-pan 22s linear infinite; -webkit-mask-image: radial-gradient(ellipse at 65% 35%, #000 25%, transparent 72%); mask-image: radial-gradient(ellipse at 65% 35%, #000 25%, transparent 72%); }
        .chero-dots { background-image: radial-gradient(rgba(14,165,233,.5) 1px, transparent 1px); background-size: 22px 22px; opacity:.15; }
        .chero-shine { background: linear-gradient(100deg, #34d399 0%, #22d3ee 30%, #a7f3d0 55%, #22d3ee 75%, #34d399 100%); background-size: 200% auto; -webkit-background-clip: text; background-clip: text; color: transparent; animation: chero-shine 6s linear infinite; }
        .chero-spin { animation: chero-spin 7s linear infinite; }
        .chero-orbit { animation: chero-orbit 16s linear infinite; }
        @media (prefers-reduced-motion: reduce) { .chero-grid,.chero-spin,.chero-orbit,.chero-shine { animation: none !important } }
      `}</style>

      {/* background layers */}
      <div className="chero-grid pointer-events-none absolute inset-0" />
      <div className="chero-dots pointer-events-none absolute inset-0" />
      <div className="pointer-events-none absolute -right-32 -top-24 size-[32rem] rounded-full bg-emerald-500/20 blur-3xl" />
      <div className="pointer-events-none absolute -left-24 bottom-0 size-96 rounded-full bg-sky-500/15 blur-3xl" />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-emerald-400/60 to-transparent" />

      <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-6 py-20 lg:grid-cols-2 lg:py-28">
        {/* left */}
        <div className="space-y-6">
          <span className="inline-flex items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-400/10 px-4 py-1.5 text-sm font-semibold text-emerald-200 backdrop-blur">
            <span className="relative flex size-2">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex size-2 rounded-full bg-emerald-400" />
            </span>
            Web3 · GIS · Real-time satellite protocol
          </span>

          <h1 className="text-4xl font-extrabold leading-[1.05] tracking-tight sm:text-5xl lg:text-6xl">
            Carbon Credits,
            <br />
            <span className="chero-shine">Verified From Orbit.</span>
          </h1>

          <p className="max-w-xl text-lg text-emerald-50/70">
            CarbonMaps measures every hectare by satellite, certifies it through independent
            verification, and settles it on-chain.{" "}
            <span className="font-semibold text-white">Proof, not promises.</span>
          </p>

          <div className="flex flex-col gap-3 pt-2 sm:flex-row sm:gap-4">
            <Link
              to="/marketplace"
              className="rounded-xl bg-emerald-500 px-8 py-3.5 text-center font-semibold text-[#06140d] shadow-[0_0_30px_-4px_rgba(16,185,129,.7)] transition hover:bg-emerald-400"
            >
              Explore Marketplace
            </Link>
            <Link
              to="/map"
              className="rounded-xl border border-white/25 bg-white/5 px-8 py-3.5 text-center font-semibold text-white backdrop-blur transition hover:border-emerald-400/60 hover:bg-white/10"
            >
              Launch Live Map →
            </Link>
          </div>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-3 text-xs text-emerald-50/60">
            <span className="inline-flex items-center gap-1.5"><Flame className="size-3.5 text-amber-brand" /> NASA EONET live</span>
            <span className="inline-flex items-center gap-1.5"><Award className="size-3.5 text-emerald-300" /> Verra &amp; Gold Standard</span>
            <span className="inline-flex items-center gap-1.5"><LinkIcon className="size-3.5 text-sky-300" /> On-chain settlement</span>
          </div>

          <div className="mt-6 flex gap-8 border-t border-white/10 pt-6">
            <div>
              <div className="text-2xl font-extrabold text-white"><CountUp end={1245000} />+</div>
              <div className="text-xs text-emerald-50/50">hectares monitored</div>
            </div>
            <div>
              <div className="text-2xl font-extrabold text-white"><CountUp end={4} /></div>
              <div className="text-xs text-emerald-50/50">carbon ecosystems</div>
            </div>
            <div>
              <div className="text-2xl font-extrabold text-emerald-300">Live</div>
              <div className="text-xs text-emerald-50/50">satellite telemetry</div>
            </div>
          </div>
        </div>

        {/* right: radar / satellite scanner */}
        <div className="relative mx-auto flex aspect-square w-full max-w-md items-center justify-center">
          {/* rings */}
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="absolute rounded-full border border-emerald-400/20"
              style={{ inset: `${i * 13}%` }}
            />
          ))}
          {/* radar sweep */}
          <div
            className="chero-spin absolute inset-[6%] rounded-full"
            style={{
              background:
                "conic-gradient(from 0deg, rgba(16,185,129,0) 0deg, rgba(16,185,129,0) 300deg, rgba(16,185,129,.45) 355deg, rgba(52,211,153,.85) 360deg)",
              WebkitMaskImage: "radial-gradient(circle, #000 60%, transparent 62%)",
              maskImage: "radial-gradient(circle, #000 60%, transparent 62%)",
            }}
          />
          {/* orbit + satellite */}
          <div className="chero-orbit absolute inset-[2%]">
            <div className="absolute left-1/2 top-0 -translate-x-1/2">
              <div className="flex size-9 items-center justify-center rounded-xl border border-sky-300/40 bg-[#06140d]/80 shadow-[0_0_20px_-2px_rgba(14,165,233,.8)] backdrop-blur">
                <Satellite className="size-5 text-sky-300" />
              </div>
            </div>
          </div>
          {/* core */}
          <div className="relative z-10 flex size-28 items-center justify-center rounded-full bg-gradient-to-br from-emerald-400 to-sky-500 shadow-[0_0_50px_-6px_rgba(16,185,129,.9)]">
            <span className="absolute inline-flex size-28 rounded-full bg-emerald-400/40" style={{ animation: "chero-ping 2.6s ease-out infinite" }} />
            <MapIcon className="relative size-12 text-[#06140d]" />
          </div>

          {/* floating data chips */}
          <div className="absolute -left-2 top-6 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs backdrop-blur" style={{ animation: "chero-float 6s ease-in-out infinite" }}>
            <div className="font-bold text-white">1,245,000 Ha</div>
            <div className="text-emerald-50/50">monitored</div>
          </div>
          <div className="absolute -right-2 top-1/3 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs backdrop-blur" style={{ animation: "chero-float 6s ease-in-out infinite", animationDelay: "1.2s" }}>
            <div className="font-bold text-emerald-300">0 anomalies</div>
            <div className="text-emerald-50/50">systems secure</div>
          </div>
          <div className="absolute bottom-6 right-4 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs backdrop-blur" style={{ animation: "chero-float 6s ease-in-out infinite", animationDelay: "2.1s" }}>
            <div className="font-bold text-sky-300">CO₂e verified</div>
            <div className="text-emerald-50/50">on-chain</div>
          </div>
        </div>
      </div>
    </header>
  );
}

function MetricsStrip() {
  const fetcher = useServerFn(getActiveFires);
  const { data } = useQuery({
    queryKey: ["nasa-fires"],
    queryFn: () => fetcher(),
    staleTime: 10 * 60 * 1000,
    refetchOnWindowFocus: false,
  });
  const fireCount = data?.events?.length ?? 0;
  const hasFires = fireCount > 0;

  return (
    <section className="border-y border-border bg-white py-12">
      <div className="mx-auto max-w-7xl px-6">
        <h2 className="mb-8 text-center text-xs font-bold uppercase tracking-widest text-muted-foreground">
          System Live Metrics (Real-Time)
        </h2>
        <div className="grid gap-6 md:grid-cols-3">
          <MetricCard
            icon={<MapIcon className="size-6 text-forest" />}
            iconBg="bg-emerald-100"
            label="Land Area Monitored"
            value={<><CountUp end={1245000} /> <span className="text-base font-medium text-muted-foreground">Ha</span></>}
            footer={<span className="text-xs font-medium text-forest">✓ Verified via LiDAR</span>}
          />
          <MetricCard
            icon={<Flame className={`size-6 ${hasFires ? "text-alert" : "text-emerald-600"}`} />}
            iconBg={hasFires ? "bg-red-100" : "bg-emerald-100"}
            label="Active Wildfire Events (NASA)"
            value={
              <span className={hasFires ? "text-alert" : "text-emerald-600"}>
                <CountUp end={fireCount} /> {fireCount === 1 ? "Event" : "Events"}
              </span>
            }
            footer={
              <span className={`text-xs font-medium ${hasFires ? "text-alert" : "text-emerald-600"}`}>
                ● Live from NASA EONET · last 10 days
              </span>
            }
          />
          <MetricCard
            icon={<LinkIcon className="size-6 text-sky" />}
            iconBg="bg-sky-100"
            label="Latest Green NFT"
            value={<>Minted #<CountUp end={4092} /></>}
            footer={<span className="text-xs font-medium text-sky">Issued as verified carbon receipts</span>}
          />
        </div>
      </div>
    </section>
  );
}

function MetricCard({
  icon, iconBg, label, value, footer,
}: {
  icon: React.ReactNode; iconBg: string; label: string;
  value: React.ReactNode; footer: React.ReactNode;
}) {
  return (
    <div className="flex items-start gap-4 rounded-2xl border border-border/60 bg-naturebag p-6">
      <span className={`rounded-xl p-3 ${iconBg}`}>{icon}</span>
      <div>
        <h3 className="text-sm font-semibold text-muted-foreground">{label}</h3>
        <p className="mt-1 text-2xl font-bold text-foreground">{value}</p>
        {footer}
      </div>
    </div>
  );
}

const pillars = [
  {
    icon: Wind,
    color: "bg-red-50 text-alert",
    title: "Disaster Mitigation",
    body: "AI checks on satellite imagery detect fire, flood and illegal logging — auto-pausing trading the moment integrity is at risk.",
    details: {
      tagline: "Real-time NASA EONET wildfire & anomaly monitoring",
      points: [
        "Live ingest of NASA EONET wildfire, storm and volcano events (refreshed every 10 minutes).",
        "Projects within a 50 km radius of an active event auto-flip to ‘Paused — Anomaly Detected’.",
        "Trading on affected credits is locked until a consultant re-verifies the site.",
        "Disaster timeline is recorded on the project's audit trail for full traceability.",
      ],
    },
  },
  {
    icon: Ruler,
    color: "bg-sky-50 text-sky",
    title: "Measuring Area",
    body: "Precise land-area and biomass measurement using remote sensing and GIS polygons drawn directly on the map.",
    details: {
      tagline: "GIS polygons + remote sensing biomass models",
      points: [
        "Draw project boundaries on an OpenStreetMap-backed Leaflet canvas.",
        "Area is auto-computed in hectares using turf.js geodesic math.",
        "Biomass density per ecosystem: Mangrove 150 · Seaweed 5 · Forest 250 · Peatland 200 tC/ha.",
        "Carbon stock is converted to CO₂e (×3.67) and tokenised as Carbon Credit Tokens (CCT).",
      ],
    },
  },
  {
    icon: Search,
    color: "bg-amber-50 text-amber-brand",
    title: "Independent Verification",
    body: "Third-party consultants audit and approve every project before a single carbon credit is ever issued.",
    details: {
      tagline: "Multi-stage human-in-the-loop audit",
      points: [
        "Workflow: Draft → Submitted → Under Verification → Site Audit → Approved / Rejected.",
        "Accredited consultants review satellite evidence, methodology and site documents.",
        "Approvals are signed and timestamped; rejections include reviewer notes for resubmission.",
        "Only credits cleared at the ‘Approved’ stage are listed on the marketplace.",
      ],
    },
  },
  {
    icon: Award,
    color: "bg-emerald-50 text-forest",
    title: "Standard Certification",
    body: "Certify against recognized methodologies (Verra VCS, Gold Standard) through a fully traceable workflow.",
    details: {
      tagline: "Compatible with the world's leading carbon standards",
      points: [
        "Supported: ISO 14064-3, Verra VCS, Gold Standard, CCB, ART TREES, ACR.",
        "Each issued credit carries a certificate number, standard and ecosystem methodology.",
        "Receipts are immutable and queryable from the public marketplace.",
        "Buyers can download the certificate PDF + audit history from their portfolio.",
      ],
    },
  },
];

function Pillars() {
  const [active, setActive] = useState<number | null>(null);
  const open = active !== null ? pillars[active] : null;
  return (
    <section className="mx-auto max-w-7xl px-6 py-16">
      <div className="mx-auto mb-12 max-w-2xl text-center">
        <h2 className="text-3xl font-bold tracking-tight text-foreground">The 4 Pillars of Carbon Integrity</h2>
        <p className="mt-2 text-muted-foreground">Every credit on CarbonMaps is measured, verified, certified and continuously monitored.</p>
      </div>
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {pillars.map(({ icon: Icon, color, title, body }, i) => (
          <button
            type="button"
            key={title}
            onClick={() => setActive(i)}
            className="group cursor-pointer rounded-2xl border border-border bg-white p-6 text-left transition hover:-translate-y-0.5 hover:border-forest/40 hover:shadow-md"
          >
            <span className={`mb-4 inline-flex size-12 items-center justify-center rounded-xl ${color}`}>
              <Icon className="size-6" />
            </span>
            <h3 className="text-lg font-bold text-foreground">{title}</h3>
            <p className="mt-2 text-sm text-muted-foreground">{body}</p>
            <span className="mt-4 inline-block text-xs font-semibold text-forest opacity-0 transition group-hover:opacity-100">
              View details →
            </span>
          </button>
        ))}
      </div>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm"
          onClick={() => setActive(null)}
        >
          <div
            className="relative max-h-[85vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-8 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setActive(null)}
              className="absolute right-4 top-4 rounded-full p-1.5 text-muted-foreground hover:bg-naturebag"
              aria-label="Close"
            >
              ✕
            </button>
            <span className={`mb-4 inline-flex size-12 items-center justify-center rounded-xl ${open.color}`}>
              <open.icon className="size-6" />
            </span>
            <h3 className="text-2xl font-bold text-foreground">{open.title}</h3>
            <p className="mt-1 text-sm font-medium text-forest">{open.details.tagline}</p>
            <p className="mt-3 text-sm text-muted-foreground">{open.body}</p>
            <ul className="mt-5 space-y-3">
              {open.details.points.map((pt) => (
                <li key={pt} className="flex gap-3 text-sm text-foreground">
                  <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-forest" />
                  <span>{pt}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </section>
  );
}

const ecosystems = [
  { emoji: "🌿", name: "Mangrove", factor: 150, border: "border-emerald-200", bg: "bg-emerald-50/60", value: "text-forest", note: "High-density coastal blue carbon with strong sequestration." },
  { emoji: "🪸", name: "Seaweed", factor: 5, border: "border-sky-200", bg: "bg-sky-50/60", value: "text-sky", note: "Fast-cycle marine biomass with a dedicated carbon engine." },
  { emoji: "🌲", name: "Forest", factor: 250, border: "border-green-200", bg: "bg-green-50/60", value: "text-forest", note: "Terrestrial canopy carbon verified via LiDAR & satellite." },
  { emoji: "🟫", name: "Peatland", factor: 200, border: "border-amber-200", bg: "bg-amber-50/60", value: "text-amber-700", note: "Deep soil carbon stores critical to avoid re-release." },
];

function Ecosystems() {
  return (
    <section className="border-y border-border bg-white py-16">
      <div className="mx-auto max-w-7xl px-6">
        <div className="mx-auto mb-12 max-w-2xl text-center">
          <h2 className="text-3xl font-bold tracking-tight text-foreground">Blue &amp; Green Carbon Modules</h2>
          <p className="mt-2 text-muted-foreground">Dedicated measurement engines tuned to each ecosystem's sequestration profile.</p>
        </div>
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {ecosystems.map((e) => (
            <div key={e.name} className={`rounded-2xl border p-6 ${e.border} ${e.bg}`}>
              <span className="mb-3 block text-4xl">{e.emoji}</span>
              <h3 className="font-bold text-foreground">{e.name}</h3>
              <p className={`mt-1 text-2xl font-extrabold ${e.value}`}>
                {e.factor} <span className="text-sm font-medium text-muted-foreground">tC/ha</span>
              </p>
              <p className="mt-2 text-xs text-muted-foreground">{e.note}</p>
            </div>
          ))}
        </div>
        <p className="mt-6 text-center text-xs text-muted-foreground">
          CO₂e = Carbon × 3.67 &nbsp;·&nbsp; 1 CCT = 1 ton CO₂e
        </p>
      </div>
    </section>
  );
}

type Project = {
  name: string; emoji: string; band: string; area: string; cct?: string;
  price: string; status: "verified" | "paused"; statusText?: string; pausedReason?: string;
};

const featured: Project[] = [
  { name: "Borneo Carbon Preservation", emoji: "🌲", band: "bg-emerald-800", area: "45,000 Ha", cct: "150,000 CCT", price: "$4,500 USD", status: "verified" },
  { name: "Sumatra Re-forestation",     emoji: "🪵", band: "bg-amber-800",   area: "12,000 Ha", price: "$1,200 USD", status: "paused", statusText: "Wildfire within 50 km", pausedReason: "Auto-paused by monitoring: a NASA-detected wildfire is active within 50 km. Trading resumes automatically once the next scan finds the area clear." },
  { name: "Amazon Mangrove Restoration", emoji: "🌿", band: "bg-teal-800",    area: "25,000 Ha", cct: "95,000 CCT",  price: "$3,100 USD", status: "verified" },
];

function Marketplace() {
  return (
    <section id="marketplace" className="mx-auto max-w-7xl px-6 py-16">
      <div className="mb-10 flex items-end justify-between">
        <div>
          <h2 className="text-3xl font-bold tracking-tight text-foreground">Carbon Credits Marketplace</h2>
          <p className="mt-1 text-muted-foreground">Invest directly in audited carbon reduction land projects.</p>
        </div>
        <Link to="/marketplace" className="hidden font-semibold text-forest hover:underline sm:block">
          View All Assets →
        </Link>
      </div>
      <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
        {featured.map((p) => <ProjectCard key={p.name} project={p} />)}
      </div>
      <div className="mt-8 text-center">
        <Link to="/marketplace" className="inline-block rounded-xl bg-forest px-6 py-3 text-sm font-semibold text-white shadow-md transition hover:bg-forest-deep">
          See all listings →
        </Link>
      </div>
    </section>
  );
}

function ProjectCard({ project: p }: { project: Project }) {
  const paused = p.status === "paused";
  return (
    <div className={`relative overflow-hidden rounded-2xl border border-border bg-white shadow-sm transition ${paused ? "opacity-75" : "hover:shadow-md"}`}>
      {paused && <div className="pointer-events-none absolute inset-0 z-10 bg-gray-900/10" />}
      <div className={`relative flex h-48 items-center justify-center ${p.band} text-white`}>
        <span className={`absolute left-4 top-4 rounded-md px-2.5 py-1 text-xs font-bold ${paused ? "bg-alert" : "bg-emerald-brand"} text-white`}>
          {paused ? "🔥 Disaster Alert: Paused" : (<><CheckCircle2 className="-mt-0.5 mr-1 inline size-3" /> Verified</>)}
        </span>
        <span className="text-5xl drop-shadow">{p.emoji}</span>
      </div>
      <div className="space-y-4 p-6">
        <div>
          <h3 className={`text-lg font-bold ${paused ? "text-muted-foreground line-through" : "text-foreground"}`}>{p.name}</h3>
          <p className={`text-sm ${paused ? "text-muted-foreground" : "text-muted-foreground"}`}>Area: {p.area}</p>
        </div>
        {paused ? (
          <>
            <div className="flex items-center justify-between rounded-xl bg-amber-50 p-3 text-sm font-medium text-amber-700">
              <span>Integrity Check:</span>
              <span>{p.statusText}</span>
            </div>
            {p.pausedReason && (
              <p className="text-xs leading-relaxed text-muted-foreground">{p.pausedReason}</p>
            )}
          </>
        ) : (
          <div className="flex items-center justify-between rounded-xl bg-naturebag p-3 text-sm">
            <span className="text-muted-foreground">Carbon Volume:</span>
            <span className="font-bold text-forest">{p.cct}</span>
          </div>
        )}
        <div className="flex items-center justify-between pt-2">
          <div>
            <span className="block text-xs text-muted-foreground">Price</span>
            <span className={`text-xl font-extrabold ${paused ? "text-muted-foreground" : "text-foreground"}`}>{p.price}</span>
          </div>
          {paused ? (
            <button disabled className="inline-flex cursor-not-allowed items-center gap-1.5 rounded-xl bg-gray-200 px-4 py-2.5 text-sm font-semibold text-muted-foreground">
              <Lock className="size-3.5" /> Trading Locked
            </button>
          ) : (
            <button className="rounded-xl bg-forest px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-forest-deep">
              Buy Credits
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function HowItWorks() {
  const steps = [
    { n: 1, title: "Register Land", body: "Draw your land polygon on the GIS map to auto-measure area." },
    { n: 2, title: "Measure Carbon", body: "Calculate carbon stock & CO₂e by ecosystem module." },
    { n: 3, title: "Get Verified", body: "Independent consultants audit and certify your project." },
    { n: 4, title: "Trade Credits", body: "Mint Green NFTs and trade verified credits on the marketplace." },
  ];
  return (
    <section id="alerts" className="bg-forest py-16 text-white">
      <div className="mx-auto max-w-7xl px-6">
        <h2 className="mb-12 text-center text-3xl font-bold tracking-tight">How CarbonMaps Works</h2>
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map((s) => (
            <div key={s.n} className="text-center">
              <div className="mx-auto mb-4 flex size-12 items-center justify-center rounded-full border border-white/20 bg-white/10 text-xl font-bold">
                {s.n}
              </div>
              <h3 className="font-semibold">{s.title}</h3>
              <p className="mt-2 text-sm text-green-100/70">{s.body}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

