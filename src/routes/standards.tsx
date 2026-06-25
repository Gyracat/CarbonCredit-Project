import { createFileRoute } from "@tanstack/react-router";
import { SiteNav, SiteFooter } from "@/components/landing/site-chrome";
import { ShieldCheck, Award, CheckCircle2, ExternalLink } from "lucide-react";

export const Route = createFileRoute("/standards")({
  head: () => ({
    meta: [
      { title: "Standard Certifications — CarbonMaps" },
      { name: "description", content: "Recognized carbon credit certification standards backing every CarbonMaps project: Verra VCS, Gold Standard, ISO 14064-3 and more." },
    ],
  }),
  component: StandardsPage,
});

type Standard = {
  badge: string;
  title: string;
  subtitle: string;
  authority: string;
  region: string;
  url: string;
  bg: string;
  ring: string;
  text: string;
  bullets: string[];
};

const STANDARDS: Standard[] = [
  {
    badge: "ISO 14064-3",
    title: "Carbon Auditor",
    subtitle: "To undertake verifications to the ISO 14064-3 Standard",
    authority: "Carbon and Energy Professionals — New Zealand",
    region: "International (ISO)",
    url: "https://www.iso.org/standard/66455.html",
    bg: "from-emerald-600 to-emerald-700",
    ring: "ring-emerald-200",
    text: "text-white",
    bullets: [
      "Independent third-party verification of GHG assertions",
      "Material discrepancy threshold ≤ 5%",
      "Annual audit cycle with full chain-of-custody",
    ],
  },
  {
    badge: "Verra VCS",
    title: "Verified Carbon Standard",
    subtitle: "World's most widely used GHG crediting program",
    authority: "Verra Registry",
    region: "Global",
    url: "https://verra.org/programs/verified-carbon-standard/",
    bg: "from-sky-600 to-sky-700",
    ring: "ring-sky-200",
    text: "text-white",
    bullets: [
      "Methodologies for AFOLU, REDD+, blue carbon",
      "Permanence buffer pool & leakage adjustments",
      "Public project registry with serialized VCUs",
    ],
  },
  {
    badge: "Gold Standard",
    title: "Gold Standard for the Global Goals",
    subtitle: "Climate + sustainable development co-benefits",
    authority: "Gold Standard Foundation",
    region: "Global",
    url: "https://www.goldstandard.org/",
    bg: "from-amber-500 to-amber-600",
    ring: "ring-amber-200",
    text: "text-white",
    bullets: [
      "Aligned with all 17 UN Sustainable Development Goals",
      "Mandatory stakeholder consultations",
      "Premium pricing for verified social impact",
    ],
  },
  {
    badge: "CCB",
    title: "Climate, Community & Biodiversity Standards",
    subtitle: "Land-based projects with measurable co-benefits",
    authority: "Verra (CCBA)",
    region: "Global",
    url: "https://verra.org/programs/ccbs/",
    bg: "from-teal-600 to-teal-700",
    ring: "ring-teal-200",
    text: "text-white",
    bullets: [
      "Net-positive climate, community and biodiversity impact",
      "Often stacked with VCS for premium credits",
      "Local livelihoods and tenure documentation",
    ],
  },
  {
    badge: "ART TREES",
    title: "Architecture for REDD+ Transactions",
    subtitle: "Jurisdictional-scale forest emissions reductions",
    authority: "ART Secretariat",
    region: "Tropical Forest Nations",
    url: "https://www.artredd.org/trees/",
    bg: "from-green-700 to-emerald-800",
    ring: "ring-green-200",
    text: "text-white",
    bullets: [
      "Jurisdictional crediting (sub-national/national)",
      "High-integrity REDD+ aligned with CORSIA",
      "TREES credits accepted by ICAO airlines",
    ],
  },
  {
    badge: "ACR",
    title: "American Carbon Registry",
    subtitle: "First private voluntary GHG registry in the world",
    authority: "Winrock International",
    region: "Americas / Global",
    url: "https://acrcarbon.org/",
    bg: "from-indigo-600 to-indigo-700",
    ring: "ring-indigo-200",
    text: "text-white",
    bullets: [
      "Compliance-grade methodologies (California, Washington)",
      "Rigorous additionality & permanence tests",
      "Transparent issuance & retirement ledger",
    ],
  },
];

function StandardsPage() {
  return (
    <div className="min-h-screen bg-naturebag">
      <SiteNav />
      <header className="border-b border-border bg-white">
        <div className="mx-auto max-w-7xl px-6 py-16 text-center">
          <span className="inline-flex items-center gap-2 rounded-full bg-emerald-100 px-4 py-1.5 text-sm font-semibold text-forest">
            <ShieldCheck className="size-4" /> Standard Certification
          </span>
          <h1 className="mt-4 text-4xl font-extrabold tracking-tight text-foreground">
            Every credit is backed by recognized standards
          </h1>
          <p className="mx-auto mt-3 max-w-2xl text-muted-foreground">
            CarbonMaps projects are audited and certified against the world's most trusted
            carbon and verification programs before a single credit is minted on-chain.
          </p>
        </div>
      </header>

      <section className="mx-auto max-w-7xl px-6 py-16">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
          {STANDARDS.map((s) => <BadgeCard key={s.badge} s={s} />)}
        </div>
      </section>

      <section className="border-t border-border bg-white py-14">
        <div className="mx-auto max-w-5xl px-6">
          <h2 className="mb-8 text-center text-2xl font-bold text-foreground">Verification Workflow</h2>
          <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              ["Project Design", "Methodology selected, baseline + GIS polygon submitted."],
              ["Validation", "Accredited DOE validates project design document (PDD)."],
              ["Implementation", "Continuous satellite monitoring & field data uploaded."],
              ["Verification & Issuance", "Auditor issues credits — minted as Green NFTs on-chain."],
            ].map(([title, body], i) => (
              <li key={title} className="rounded-2xl border border-border bg-naturebag p-5">
                <div className="mb-2 flex size-9 items-center justify-center rounded-full bg-forest text-sm font-bold text-white">
                  {i + 1}
                </div>
                <h3 className="font-semibold text-foreground">{title}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <SiteFooter />
    </div>
  );
}

function BadgeCard({ s }: { s: Standard }) {
  return (
    <div className="group rounded-3xl border border-border bg-white p-6 shadow-sm transition hover:shadow-lg">
      {/* Shield-style certified badge */}
      <div className={`relative mx-auto mb-5 w-56 ${s.text}`}>
        <ShieldShape className={`bg-gradient-to-b ${s.bg} ring-4 ${s.ring}`}>
          <div className="flex h-full flex-col items-center justify-between px-4 py-5 text-center">
            <div className="w-full rounded-md bg-white/95 px-2 py-1.5">
              <span className="block text-[11px] font-bold uppercase tracking-widest text-emerald-700">
                Certified
              </span>
            </div>
            <div className="px-1">
              <div className="text-lg font-extrabold leading-tight">{s.badge}</div>
              <div className="mt-1 text-[10px] leading-snug opacity-90">{s.subtitle}</div>
            </div>
            <div className="w-full rounded-md bg-white/95 px-2 py-1 text-[9px] leading-tight text-gray-700">
              {s.authority}
            </div>
          </div>
        </ShieldShape>
      </div>

      <div className="text-center">
        <h3 className="text-lg font-bold text-foreground">{s.title}</h3>
        <p className="mt-1 text-xs uppercase tracking-wider text-muted-foreground">{s.region}</p>
      </div>
      <ul className="mt-4 space-y-2 text-sm text-muted-foreground">
        {s.bullets.map((b) => (
          <li key={b} className="flex items-start gap-2">
            <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-brand" />
            <span>{b}</span>
          </li>
        ))}
      </ul>
      <a
        href={s.url}
        target="_blank"
        rel="noreferrer"
        className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-forest hover:underline"
      >
        Visit registry <ExternalLink className="size-3.5" />
      </a>
    </div>
  );
}

function ShieldShape({ className, children }: { className: string; children: React.ReactNode }) {
  // Shield silhouette via clip-path. Aspect roughly 1:1.15.
  return (
    <div
      className={`relative aspect-[1/1.15] w-full overflow-hidden ${className}`}
      style={{
        clipPath:
          "polygon(10% 0, 90% 0, 100% 12%, 100% 60%, 50% 100%, 0 60%, 0 12%)",
      }}
    >
      <div className="absolute right-2 top-2">
        <Award className="size-4 opacity-60" />
      </div>
      <div className="h-full w-full">{children}</div>
    </div>
  );
}