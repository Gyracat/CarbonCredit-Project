import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { getRetirementByCert } from "@/lib/retirements.functions";
import { SiteNav, SiteFooter } from "@/components/landing/site-chrome";
import { FileCheck2, Leaf, MapPin, Award, Printer, ArrowLeft, ShieldCheck } from "lucide-react";

const certQuery = (certificateNo: string) =>
  queryOptions({
    queryKey: ["retirement", certificateNo],
    queryFn: () => getRetirementByCert({ data: { certificateNo } }),
  });

export const Route = createFileRoute("/retirement/$certNo")({
  head: (ctx) => {
    const certNo = ctx.params.certNo;
    return {
      meta: [
        { title: `Retirement Certificate ${certNo} — CarbonMaps` },
        { name: "description", content: `Verified carbon credit retirement certificate ${certNo} issued by CarbonMaps.` },
        { property: "og:title", content: `Retirement Certificate ${certNo} — CarbonMaps` },
        { property: "og:description", content: `Verified carbon credit retirement certificate ${certNo} issued by CarbonMaps.` },
      ],
    };
  },
  loader: async ({ params, context }) => {
    const data = await context.queryClient.ensureQueryData(certQuery(params.certNo));
    if (!data) throw notFound();
    return data;
  },
  component: RetirementCertificatePage,
  errorComponent: ({ error }) => (
    <div className="min-h-screen bg-naturebag">
      <SiteNav />
      <main className="mx-auto max-w-3xl px-6 py-16 text-center">
        <p className="text-sm text-muted-foreground">{error.message}</p>
      </main>
      <SiteFooter />
    </div>
  ),
  notFoundComponent: () => (
    <div className="min-h-screen bg-naturebag">
      <SiteNav />
      <main className="mx-auto max-w-3xl px-6 py-16 text-center">
        <p className="text-lg font-semibold">Certificate not found</p>
        <Link to="/registry" className="mt-3 inline-block text-forest underline">View registry</Link>
      </main>
      <SiteFooter />
    </div>
  ),
});

function RetirementCertificatePage() {
  const params = Route.useParams();
  const { data } = useSuspenseQuery(certQuery(params.certNo));
  const r = data!;
  const proj = (r.projects as Array<{ id: string; name: string; ecosystem: string; cover_emoji: string | null; region: string | null; country: string | null }>)[0] ?? null;
  const credit = (r.carbon_credits as Array<{ standard: string | null }>)[0] ?? null;
  const co2e = Number(r.volume_cct);

  return (
    <div className="min-h-screen bg-naturebag">
      <SiteNav />
      <main className="mx-auto max-w-3xl px-6 py-10">
        <div className="mb-4 flex items-center justify-between">
          <Link to="/registry" className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-forest">
            <ArrowLeft className="size-4" /> Back to registry
          </Link>
          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 rounded-xl border border-border bg-white px-4 py-2 text-sm font-medium transition hover:bg-naturebag"
          >
            <Printer className="size-4" /> Print
          </button>
        </div>

        <div className="overflow-hidden rounded-3xl border border-emerald-200 bg-white shadow-lg print:shadow-none">
          <div className="bg-forest px-8 py-8 text-center text-white">
            <div className="mx-auto mb-4 flex size-16 items-center justify-center rounded-full bg-white/20">
              <ShieldCheck className="size-8" />
            </div>
            <p className="text-sm font-semibold uppercase tracking-widest text-emerald-100">Carbon Credit Retirement Certificate</p>
            <h1 className="mt-2 text-3xl font-extrabold tracking-tight">{r.certificate_no}</h1>
          </div>

          <div className="space-y-6 p-8">
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="rounded-2xl border border-border bg-naturebag p-4 text-center">
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Volume retired</p>
                <p className="mt-1 text-2xl font-bold text-forest">{Number(r.volume_cct).toLocaleString()} <span className="text-sm font-medium">CCT</span></p>
              </div>
              <div className="rounded-2xl border border-border bg-naturebag p-4 text-center">
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">CO₂e offset</p>
                <p className="mt-1 text-2xl font-bold text-sky">{co2e.toLocaleString()} <span className="text-sm font-medium">t</span></p>
              </div>
              <div className="rounded-2xl border border-border bg-naturebag p-4 text-center">
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Retired on</p>
                <p className="mt-1 text-lg font-bold text-foreground">{new Date(r.created_at ?? "").toLocaleDateString()}</p>
              </div>
            </div>

            <div className="grid gap-6 sm:grid-cols-2">
              <div>
                <p className="mb-2 flex items-center gap-2 text-sm font-semibold text-muted-foreground">
                  <Leaf className="size-4" /> Project
                </p>
                <div className="rounded-2xl border border-border bg-naturebag p-4">
                  <div className="flex items-center gap-3">
                    <span className="text-3xl">{proj?.cover_emoji ?? "🌲"}</span>
                    <div>
                      <p className="font-bold text-foreground">{proj?.name ?? "Unknown project"}</p>
                      <p className="text-xs capitalize text-muted-foreground">{proj?.ecosystem}</p>
                    </div>
                  </div>
                  <p className="mt-2 flex items-center gap-1 text-xs text-muted-foreground">
                    <MapPin className="size-3.5" /> {[proj?.region, proj?.country].filter(Boolean).join(", ") || "Location pending"}
                  </p>
                </div>
              </div>
              <div>
                <p className="mb-2 flex items-center gap-2 text-sm font-semibold text-muted-foreground">
                  <Award className="size-4" /> Standard & beneficiary
                </p>
                <div className="rounded-2xl border border-border bg-naturebag p-4">
                  <p className="font-medium text-foreground">{credit?.standard ?? "Verified Carbon Standard"}</p>
                  <p className="mt-1 text-xs text-muted-foreground">Beneficiary: {r.beneficiary_name || "Retired on behalf of the account holder"}</p>
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-border bg-naturebag p-5">
              <p className="text-sm font-semibold text-foreground">Retirement reason</p>
              <p className="mt-1 text-sm text-muted-foreground">{r.reason}</p>
            </div>

            <div className="flex items-center gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
              <FileCheck2 className="size-5 shrink-0" />
              <p>This retirement is permanent and recorded on the CarbonMaps public registry. Retired credits cannot be traded or resold.</p>
            </div>
          </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
