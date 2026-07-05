import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Printer, ArrowLeft, ShieldCheck, BadgeCheck } from "lucide-react";
import { getCertificate, type Certificate } from "@/lib/certificate.functions";

export const Route = createFileRoute("/certificate/$certNo")({
  ssr: false,
  head: () => ({ meta: [{ title: "Certificate — CarbonMaps" }] }),
  component: CertificatePage,
});

const ECO_EMOJI: Record<string, string> = {
  forest: "🌲",
  mangrove: "🌿",
  seaweed: "🪸",
  peatland: "🟫",
};

function fmt(n: number) {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(2)}M`;
  if (n >= 1_000) return n.toLocaleString(undefined, { maximumFractionDigits: 0 });
  return n.toLocaleString(undefined, { maximumFractionDigits: 0 });
}

function CertificatePage() {
  const { certNo } = Route.useParams();
  const fetcher = useServerFn(getCertificate);
  const { data, isLoading } = useQuery<Certificate | null>({
    queryKey: ["certificate", certNo],
    queryFn: () => fetcher({ data: { certNo } }),
  });

  return (
    <div className="min-h-screen bg-naturebag py-10 print:bg-white print:py-0">
      <style>{`@media print {.no-print{display:none!important}.cert-shell{box-shadow:none!important;margin:0!important}}`}</style>

      <div className="mx-auto max-w-3xl px-6">
        <div className="no-print mb-4 flex items-center justify-between">
          <Link to="/marketplace" className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-forest">
            <ArrowLeft className="size-4" /> Marketplace
          </Link>
          {data && (
            <button
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 rounded-xl bg-forest px-4 py-2 text-sm font-semibold text-white transition hover:bg-forest-deep"
            >
              <Printer className="size-4" /> Print / Save PDF
            </button>
          )}
        </div>

        {isLoading ? (
          <div className="h-[520px] animate-pulse rounded-xl bg-white" />
        ) : !data ? (
          <div className="rounded-2xl border border-dashed border-border bg-white p-12 text-center">
            <ShieldCheck className="mx-auto size-8 text-muted-foreground" />
            <p className="mt-3 font-semibold text-foreground">Certificate not found</p>
            <p className="mt-1 text-sm text-muted-foreground">
              No approved certificate matches <span className="font-mono">{certNo}</span>.
            </p>
          </div>
        ) : (
          <Cert data={data} certNo={certNo} />
        )}
      </div>
    </div>
  );
}

function Cert({ data, certNo }: { data: Certificate; certNo: string }) {
  const issued = data.issuedAt
    ? new Date(data.issuedAt).toLocaleDateString(undefined, {
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    : "—";

  return (
    <div className="cert-shell rounded-md bg-white p-1.5 shadow-xl" style={{ border: "2px solid #C9A24B" }}>
      <div className="relative overflow-hidden rounded-sm p-8 sm:p-10" style={{ border: "1px solid #1E4620" }}>
        {/* watermark */}
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-[0.04]">
          <svg width="340" height="340" viewBox="0 0 100 100">
            <circle cx="50" cy="50" r="48" fill="none" stroke="#1E4620" strokeWidth="1" />
            <path d="M50 22c-9 10-9 24 0 40 9-16 9-30 0-40z" fill="#1E4620" />
          </svg>
        </div>

        {/* header */}
        <div className="relative flex items-center justify-between">
          <span className="text-lg font-semibold text-forest">
            🌱 Carbon<span className="text-sky">Maps</span>
          </span>
          <span
            className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold"
            style={{ border: "1px solid #C9A24B", color: "#8a6d24" }}
          >
            <BadgeCheck className="size-3.5" /> {data.standardLabel} aligned
          </span>
        </div>

        {/* title */}
        <div className="relative mt-6 text-center">
          <h1 className="font-serif text-3xl tracking-wide text-forest">Certificate of Carbon Verification</h1>
          <div className="mx-auto my-3 h-0.5 w-16" style={{ background: "#C9A24B" }} />
          <p className="text-sm text-muted-foreground">This is to certify that</p>
          <p className="mt-1 font-serif text-2xl text-foreground">{data.projectName}</p>
          <p className="mx-auto mt-2 max-w-md text-xs text-muted-foreground">
            has been independently verified and certified for carbon sequestration under the{" "}
            {data.standardLabel} methodology.
          </p>
        </div>

        {/* metrics */}
        <div className="relative mt-6 grid grid-cols-4 gap-2.5">
          <Tile v={`${fmt(data.areaHa)}`} l="hectares" tone="text-forest" />
          <Tile v={`${fmt(data.carbonTon)}`} l="tonnes C" tone="text-forest" />
          <Tile v={`${fmt(data.co2eTon)}`} l="t CO₂e" tone="text-sky" />
          <Tile v={`${fmt(data.creditsIssued)}`} l="CCT issued" tone="text-emerald-600" />
        </div>

        {/* footer */}
        <div className="relative mt-7 flex items-end justify-between gap-4">
          <div>
            <p className="text-[11px] text-muted-foreground">Certificate No.</p>
            <p className="font-mono text-sm font-semibold text-forest">{data.certificateNo}</p>
            <p className="mt-2 text-[11px] text-muted-foreground">
              Issued {issued} · {ECO_EMOJI[data.ecosystem] ?? "🌍"}{" "}
              <span className="capitalize">{data.ecosystem}</span>
              {(data.region || data.country) &&
                ` · ${[data.region, data.country].filter(Boolean).join(", ")}`}
            </p>
            <p className="mt-1 text-[11px] text-muted-foreground">
              Audit checks passed: {data.checksPassed}/{data.checksTotal}
            </p>
          </div>

          <div className="text-center">
            <Seal />
            <p className="mt-1 font-serif text-sm italic text-foreground">{data.verifierName}</p>
            <p className="text-[10px] text-muted-foreground">Independent Verifier</p>
          </div>
        </div>

        <p className="relative mt-6 text-center text-[10px] text-muted-foreground">
          Verify authenticity at carbonmaps · /certificate/{certNo}
        </p>
      </div>
    </div>
  );
}

function Tile({ v, l, tone }: { v: string; l: string; tone: string }) {
  return (
    <div className="rounded-lg bg-naturebag py-2.5 text-center">
      <div className={`text-base font-bold ${tone}`}>{v}</div>
      <div className="text-[10px] text-muted-foreground">{l}</div>
    </div>
  );
}

function Seal() {
  return (
    <svg width="76" height="76" viewBox="0 0 100 100" className="mx-auto">
      <defs>
        <path id="ring" d="M50 50 m-37 0 a37 37 0 1 1 74 0 a37 37 0 1 1 -74 0" />
      </defs>
      <circle cx="50" cy="50" r="46" fill="#1E4620" />
      <circle cx="50" cy="50" r="38" fill="none" stroke="#C9A24B" strokeWidth="1.5" />
      <text fill="#C9A24B" fontSize="7.5" letterSpacing="1.5" fontWeight="500">
        <textPath href="#ring" startOffset="0">
          · CARBONMAPS · INDEPENDENTLY VERIFIED
        </textPath>
      </text>
      <path d="M50 32c-7 8-7 20 0 34 7-14 7-26 0-34z" fill="#fff" />
      <path d="M38 52l8 8 16-18" fill="none" stroke="#C9A24B" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
