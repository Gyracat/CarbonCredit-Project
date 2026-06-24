import { createFileRoute } from "@tanstack/react-router";
import { Link } from "@tanstack/react-router";
import { CountUp } from "@/components/landing/count-up";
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
  Wallet,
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
      <Navbar />
      <Hero />
      <MetricsStrip />
      <Pillars />
      <Ecosystems />
      <Marketplace />
      <HowItWorks />
      <Footer />
    </div>
  );
}

function Navbar() {
  return (
    <nav className="sticky top-0 z-50 border-b border-border bg-white/90 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
        <Link to="/" className="flex items-center gap-2 text-2xl font-extrabold tracking-tight">
          <Sprout className="size-6 text-forest" />
          <span className="text-forest">Carbon<span className="text-sky">Maps</span></span>
        </Link>
        <div className="hidden gap-8 font-medium text-muted-foreground md:flex">
          <a href="#home" className="transition hover:text-forest">Home</a>
          <a href="#map" className="transition hover:text-forest">Interactive Map</a>
          <a href="#marketplace" className="transition hover:text-forest">Marketplace</a>
          <a href="#alerts" className="transition hover:text-forest">Disaster Alerts</a>
        </div>
        <button className="inline-flex items-center gap-2 rounded-full bg-forest px-5 py-2.5 text-sm font-semibold text-white shadow-md transition hover:bg-forest-deep">
          <Wallet className="size-4" />
          Connect Wallet
        </button>
      </div>
    </nav>
  );
}

function Hero() {
  return (
    <header id="home" className="mx-auto grid max-w-7xl items-center gap-12 px-6 py-16 lg:grid-cols-2 lg:py-24">
      <div className="space-y-6">
        <span className="inline-block rounded-full bg-emerald-100 px-4 py-1.5 text-sm font-semibold text-forest">
          🚀 Web3 GIS Carbon Protocol
        </span>
        <h1 className="text-4xl font-extrabold leading-tight tracking-tight text-foreground lg:text-5xl">
          Decentralized Carbon Offset Powered by Real-Time GIS &amp; Blockchain
        </h1>
        <p className="text-lg text-muted-foreground">
          Monitor forest land area precisely using remote-sensing satellites and prevent
          deforestation integrity loss with automated AI disaster checks.
        </p>
        <div className="flex flex-col gap-3 pt-2 sm:flex-row sm:gap-4">
          <a
            href="#map"
            className="rounded-xl bg-forest px-8 py-3.5 text-center font-semibold text-white shadow-lg transition hover:bg-forest-deep"
          >
            Launch Interactive Map
          </a>
          <a
            href="#marketplace"
            className="rounded-xl border-2 border-border px-8 py-3.5 text-center font-semibold text-foreground transition hover:border-forest hover:text-forest"
          >
            Explore Marketplace
          </a>
        </div>
      </div>
      <div className="relative flex h-80 items-center justify-center overflow-hidden rounded-3xl border border-emerald-200/50 bg-gradient-to-br from-emerald-50 to-emerald-100 p-8 shadow-inner lg:h-96">
        <div
          className="absolute inset-0 animate-pulse opacity-25"
          style={{
            backgroundImage: "radial-gradient(#0EA5E9 1px, transparent 1px)",
            backgroundSize: "16px 16px",
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-tr from-transparent via-emerald-50/0 to-sky-100/30" />
        <div className="relative z-10 text-center">
          <Satellite className="mx-auto mb-3 size-14 text-forest" />
          <span className="block text-xl font-extrabold text-forest">Satellite Matrix Active</span>
          <span className="text-sm text-muted-foreground">Scanning &amp; Mapping Forest Land Biomass</span>
          <div className="mt-4 inline-flex items-center gap-2 rounded-full bg-white/80 px-3 py-1 text-xs font-medium text-forest shadow-sm">
            <span className="size-2 animate-pulse rounded-full bg-emerald-brand" />
            Live telemetry
          </div>
        </div>
      </div>
    </header>
  );
}

function MetricsStrip() {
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
            icon={<Flame className="size-6 text-sky" />}
            iconBg="bg-sky-100"
            label="Active Fire Alerts"
            value={<span className="text-emerald-600"><CountUp end={0} /> Active Alerts</span>}
            footer={<span className="text-xs font-medium text-emerald-600">● Forest System Secure</span>}
          />
          <MetricCard
            icon={<LinkIcon className="size-6 text-sky" />}
            iconBg="bg-sky-100"
            label="Latest Green NFT"
            value={<>Minted #<CountUp end={4092} /></>}
            footer={<span className="text-xs font-medium text-sky">Deployed on Polygon (MATIC)</span>}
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
  { icon: Wind, color: "bg-red-50 text-alert", title: "Disaster Mitigation", body: "AI checks on satellite imagery detect fire, flood and illegal logging — auto-pausing trading the moment integrity is at risk." },
  { icon: Ruler, color: "bg-sky-50 text-sky", title: "Measuring Area", body: "Precise land-area and biomass measurement using remote sensing and GIS polygons drawn directly on the map." },
  { icon: Search, color: "bg-amber-50 text-amber-brand", title: "Independent Verification", body: "Third-party consultants audit and approve every project before a single carbon credit is ever issued." },
  { icon: Award, color: "bg-emerald-50 text-forest", title: "Standard Certification", body: "Certify against recognized methodologies (Verra VCS, Gold Standard) through a fully traceable workflow." },
];

function Pillars() {
  return (
    <section className="mx-auto max-w-7xl px-6 py-16">
      <div className="mx-auto mb-12 max-w-2xl text-center">
        <h2 className="text-3xl font-bold tracking-tight text-foreground">The 4 Pillars of Carbon Integrity</h2>
        <p className="mt-2 text-muted-foreground">Every credit on CarbonMaps is measured, verified, certified and continuously monitored.</p>
      </div>
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {pillars.map(({ icon: Icon, color, title, body }) => (
          <div key={title} className="rounded-2xl border border-border bg-white p-6 transition hover:shadow-md">
            <span className={`mb-4 inline-flex size-12 items-center justify-center rounded-xl ${color}`}>
              <Icon className="size-6" />
            </span>
            <h3 className="text-lg font-bold text-foreground">{title}</h3>
            <p className="mt-2 text-sm text-muted-foreground">{body}</p>
          </div>
        ))}
      </div>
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
  price: string; status: "verified" | "paused"; statusText?: string;
};

const featured: Project[] = [
  { name: "Borneo Carbon Preservation", emoji: "🌲", band: "bg-emerald-800", area: "45,000 Ha", cct: "150,000 CCT", price: "4,500 MATIC", status: "verified" },
  { name: "Sumatra Re-forestation",     emoji: "🪵", band: "bg-amber-800",   area: "12,000 Ha", price: "1,200 MATIC", status: "paused", statusText: "Anomaly Detected" },
  { name: "Amazon Mangrove Restoration", emoji: "🌿", band: "bg-teal-800",    area: "25,000 Ha", cct: "95,000 CCT",  price: "3,100 MATIC", status: "verified" },
];

function Marketplace() {
  return (
    <section id="marketplace" className="mx-auto max-w-7xl px-6 py-16">
      <div className="mb-10 flex items-end justify-between">
        <div>
          <h2 className="text-3xl font-bold tracking-tight text-foreground">Carbon Credits Marketplace</h2>
          <p className="mt-1 text-muted-foreground">Invest directly in audited carbon reduction land projects.</p>
        </div>
        <a href="#marketplace" className="hidden font-semibold text-forest hover:underline sm:block">
          View All Assets →
        </a>
      </div>
      <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
        {featured.map((p) => <ProjectCard key={p.name} project={p} />)}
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
          <div className="flex items-center justify-between rounded-xl bg-amber-50 p-3 text-sm font-medium text-amber-700">
            <span>Integrity Check:</span>
            <span>{p.statusText}</span>
          </div>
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

function Footer() {
  return (
    <footer className="border-t border-border bg-white py-8">
      <div className="mx-auto max-w-7xl px-6 text-center text-sm text-muted-foreground">
        © 2026 CarbonMaps Protocol. All rights reserved.
      </div>
    </footer>
  );
}
