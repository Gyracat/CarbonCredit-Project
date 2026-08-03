import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import {
  ArrowLeft,
  ShieldCheck,
  ShieldAlert,
  CheckCircle2,
  XCircle,
  RefreshCw,
  User,
  FileText,
} from "lucide-react";
import { SiteNav, SiteFooter } from "@/components/landing/site-chrome";
import {
  getVerificationDetail,
  startReview,
  decideVerification,
  DEFAULT_CHECKLIST,
} from "@/lib/verification-review.functions";

export const Route = createFileRoute("/_authenticated/app/verify/$id")({
  ssr: false,
  head: () => ({ meta: [{ title: "Review — CarbonMaps" }] }),
  component: ReviewPage,
});

const ECO_COLOR: Record<string, string> = {
  forest: "#16a34a",
  mangrove: "#0d9488",
  seaweed: "#0ea5e9",
  peatland: "#d97706",
};

function ReviewPage() {
  const { id } = Route.useParams();
  const navigate = useNavigate();
  const detailFetcher = useServerFn(getVerificationDetail);
  const start = useServerFn(startReview);
  const decide = useServerFn(decideVerification);

  const { data, isLoading, refetch } = useQuery({
    queryKey: ["verify-detail", id],
    queryFn: () => detailFetcher({ data: { id } }),
  });

  useEffect(() => {
    if (data?.verification?.status === "submitted") {
      start({ data: { id } }).then(() => refetch());
    }
  }, [data?.verification?.status]);

  const [checklist, setChecklist] = useState(
    DEFAULT_CHECKLIST.map((c) => ({ ...c, passed: false })),
  );
  const [notes, setNotes] = useState("");
  const [changeReq, setChangeReq] = useState("");
  const [busy, setBusy] = useState<string>("");

  const project = data?.project;
  const verification = data?.verification;
  const submitter = data?.submitter;
  const decided = verification && ["approved", "rejected"].includes(verification.status);
  const allChecked = checklist.every((c) => c.passed);

  const mapRef = useRef<HTMLDivElement>(null);
  const mapInst = useRef<any>(null);

  useEffect(() => {
    if (!project?.geojson || !mapRef.current || mapInst.current) return;
    let cancelled = false;
    (async () => {
      const L = (await import("leaflet")).default;
      await import("leaflet/dist/leaflet.css");
      if (cancelled || !mapRef.current) return;
      const map = L.map(mapRef.current, { scrollWheelZoom: false }).setView(
        [project.lat ?? 0, project.lng ?? 0],
        9,
      );
      L.tileLayer("https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png", {
        attribution: "© OpenStreetMap · © CARTO",
        maxZoom: 20,
      }).addTo(map);
      try {
        const color = ECO_COLOR[project.ecosystem] ?? "#16a34a";
        const layer = L.geoJSON(project.geojson as any, {
          style: { color, weight: 2, fillColor: color, fillOpacity: 0.25 },
        }).addTo(map);
        map.fitBounds(layer.getBounds().pad(0.3));
      } catch {
        L.marker([project.lat ?? 0, project.lng ?? 0]).addTo(map);
      }
      mapInst.current = map;
    })();
    return () => {
      cancelled = true;
      if (mapInst.current) {
        mapInst.current.remove();
        mapInst.current = null;
      }
    };
  }, [project?.id]);

  async function submitDecision(decision: "approve" | "changes" | "reject") {
    if (decision === "approve" && !allChecked) {
      toast.error("Tick every checklist item before approving");
      return;
    }
    if (decision === "changes" && changeReq.trim().length < 3) {
      toast.error("Describe what needs to change");
      return;
    }
    setBusy(decision);
    try {
      const res = await decide({
        data: { verificationId: id, decision, checklist, auditNotes: notes, changeRequest: changeReq },
      });
      if (decision === "approve")
        toast.success(`Approved · certificate ${(res as any).certificate_no}`);
      else if (decision === "changes") toast.success("Sent back to owner for changes");
      else toast.success("Project rejected");
      navigate({ to: "/app/verify" });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Action failed");
    } finally {
      setBusy("");
    }
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-naturebag">
        <SiteNav />
        <div className="mx-auto max-w-6xl px-6 py-10">
          <div className="h-96 animate-pulse rounded-2xl bg-white" />
        </div>
      </div>
    );
  }

  const evidence: string[] = Array.isArray(verification?.evidence_urls)
    ? verification!.evidence_urls
    : [];
  const anomaly = project?.disaster_status === "anomaly" || (data?.activeAlerts ?? 0) > 0;

  return (
    <div className="min-h-screen bg-naturebag">
      <SiteNav />
      <main className="mx-auto max-w-6xl px-6 py-8">
        <button
          onClick={() => navigate({ to: "/app/verify" })}
          className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-forest"
        >
          <ArrowLeft className="size-4" /> Back to queue
        </button>

        <div className="grid gap-6 lg:grid-cols-5">
          <div className="space-y-4 lg:col-span-3">
            <div className="rounded-2xl border border-border bg-white p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h1 className="text-2xl font-bold text-foreground">{project?.name}</h1>
                  <p className="text-sm text-muted-foreground">
                    <span className="capitalize">{project?.ecosystem}</span> ·{" "}
                    {[project?.region, project?.country].filter(Boolean).join(", ") || "—"}
                  </p>
                </div>
                <span className="rounded-full bg-forest/10 px-3 py-1 text-xs font-semibold text-forest">
                  {verification?.standard === "gold_standard" ? "Gold Standard" : "Verra VCS"}
                </span>
              </div>

              <div className="mt-4 grid grid-cols-3 gap-3">
                <Metric label="Area" value={`${Number(project?.area_ha ?? 0).toLocaleString()} ha`} />
                <Metric label="Carbon" value={`${Math.round(project?.carbon_ton ?? 0).toLocaleString()} tC`} />
                <Metric label="CO₂e" value={`${Math.round(project?.co2e_ton ?? 0).toLocaleString()} t`} />
              </div>

              <div className="mt-4 flex items-center gap-2 text-sm">
                <User className="size-4 text-muted-foreground" />
                <span className="text-muted-foreground">Submitted by:</span>
                <span className="font-medium text-foreground">
                  {submitter?.full_name || submitter?.org || submitter?.email || "Unknown"}
                </span>
              </div>

              {anomaly ? (
                <div className="mt-3 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                  <ShieldAlert className="size-4" /> Disaster / integrity anomaly detected on this land.
                </div>
              ) : (
                <div className="mt-3 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700">
                  <ShieldCheck className="size-4" /> No active anomaly — satellite status secure.
                </div>
              )}
            </div>

            <div className="overflow-hidden rounded-2xl border border-border bg-white">
              <div ref={mapRef} style={{ height: "40vh", width: "100%" }} />
            </div>

            <div className="rounded-2xl border border-border bg-white p-5">
              <h3 className="flex items-center gap-2 font-semibold text-foreground">
                <FileText className="size-4 text-forest" /> Evidence ({evidence.length})
              </h3>
              {verification?.note && (
                <p className="mt-2 rounded-lg bg-naturebag p-3 text-sm text-muted-foreground">
                  “{verification.note}”
                </p>
              )}
              {evidence.length === 0 ? (
                <p className="mt-2 text-sm text-muted-foreground">No files attached.</p>
              ) : (
                <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-4">
                  {evidence.map((url, i) => (
                    <a
                      key={i}
                      href={url}
                      target="_blank"
                      rel="noreferrer"
                      className="block aspect-square overflow-hidden rounded-lg border border-border bg-naturebag"
                    >
                      {/\.(png|jpe?g|gif|webp)$/i.test(url) ? (
                        <img src={url} alt={`evidence ${i + 1}`} className="h-full w-full object-cover" />
                      ) : (
                        <span className="flex h-full w-full items-center justify-center text-muted-foreground">
                          <FileText className="size-6" />
                        </span>
                      )}
                    </a>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="lg:col-span-2">
            <div className="sticky top-24 space-y-4">
              <div className="rounded-2xl border border-border bg-white p-5">
                <h3 className="font-semibold text-foreground">Audit checklist</h3>
                <p className="text-xs text-muted-foreground">All items required to approve.</p>
                <div className="mt-3 space-y-2">
                  {checklist.map((c, i) => (
                    <label
                      key={c.key}
                      className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-border p-2.5 hover:bg-naturebag"
                    >
                      <input
                        type="checkbox"
                        checked={c.passed}
                        disabled={!!decided}
                        onChange={(e) =>
                          setChecklist((prev) =>
                            prev.map((x, j) => (j === i ? { ...x, passed: e.target.checked } : x)),
                          )
                        }
                        className="mt-0.5 size-4 accent-forest"
                      />
                      <span className="text-sm text-foreground">{c.label}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div className="rounded-2xl border border-border bg-white p-5">
                <label className="text-sm font-medium text-muted-foreground">Audit notes</label>
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  rows={3}
                  disabled={!!decided}
                  placeholder="Findings, observations…"
                  className="mt-1 w-full resize-none rounded-lg border border-border bg-naturebag px-3 py-2 text-sm outline-none focus:border-forest"
                />
                <label className="mt-3 block text-sm font-medium text-muted-foreground">
                  Change request (if sending back)
                </label>
                <textarea
                  value={changeReq}
                  onChange={(e) => setChangeReq(e.target.value)}
                  rows={2}
                  disabled={!!decided}
                  placeholder="What must the owner fix?"
                  className="mt-1 w-full resize-none rounded-lg border border-border bg-naturebag px-3 py-2 text-sm outline-none focus:border-forest"
                />
              </div>

              {decided ? (
                <div className="rounded-2xl border border-border bg-white p-5 text-center text-sm text-muted-foreground">
                  This verification is closed ({verification.status}).
                </div>
              ) : (
                <div className="space-y-2">
                  <button
                    onClick={() => submitDecision("approve")}
                    disabled={!!busy || !allChecked}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-forest px-4 py-3 font-semibold text-white transition hover:bg-forest-deep disabled:opacity-50"
                  >
                    <CheckCircle2 className="size-5" />
                    {busy === "approve" ? "Approving…" : "Approve & certify"}
                  </button>
                  <div className="flex gap-2">
                    <button
                      onClick={() => submitDecision("changes")}
                      disabled={!!busy}
                      className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-amber-300 bg-amber-50 px-4 py-2.5 text-sm font-semibold text-amber-700 transition hover:bg-amber-100 disabled:opacity-50"
                    >
                      <RefreshCw className="size-4" /> Request changes
                    </button>
                    <button
                      onClick={() => submitDecision("reject")}
                      disabled={!!busy}
                      className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-red-300 bg-red-50 px-4 py-2.5 text-sm font-semibold text-red-700 transition hover:bg-red-100 disabled:opacity-50"
                    >
                      <XCircle className="size-4" /> Reject
                    </button>
                  </div>
                  <p className="text-center text-[11px] text-muted-foreground">
                    Independent review · you cannot verify your own projects
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-naturebag p-3 text-center">
      <div className="text-base font-bold text-foreground">{value}</div>
      <div className="text-[11px] text-muted-foreground">{label}</div>
    </div>
  );
}
