import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Radar, ShieldCheck, ShieldAlert, Flame, RefreshCw, Satellite, Clock } from "lucide-react";
import { SiteNav, SiteFooter } from "@/components/landing/site-chrome";
import { getMonitoringState, runMonitoringScan } from "@/lib/monitoring.functions";

export const Route = createFileRoute("/_authenticated/app/monitor")({
  ssr: false,
  head: () => ({ meta: [{ title: "Project Monitoring — CarbonMaps" }] }),
  component: MonitorPage,
});

const ECO_EMOJI: Record<string, string> = {
  forest: "🌲",
  mangrove: "🌿",
  seaweed: "🪸",
  peatland: "🟫",
};

function timeAgo(iso: string | null) {
  if (!iso) return "never";
  const s = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return `${Math.floor(s / 86400)}d ago`;
}

function MonitorPage() {
  const stateFetcher = useServerFn(getMonitoringState);
  const scan = useServerFn(runMonitoringScan);
  const { data, isLoading, refetch } = useQuery({
    queryKey: ["monitoring-state"],
    queryFn: () => stateFetcher(),
  });
  const [scanning, setScanning] = useState(false);

  const projects = data?.projects ?? [];
  const anomalies = projects.filter((p: any) => p.disaster_status === "anomaly").length;
  const secure = projects.length - anomalies;

  async function handleScan() {
    setScanning(true);
    try {
      const res = await scan({});
      const parts = [`${res.scanned} scanned`, `${res.fireCount} active fires`];
      if (res.newlyPaused.length) parts.push(`${res.newlyPaused.length} paused`);
      if (res.recovered.length) parts.push(`${res.recovered.length} recovered`);
      toast.success(`Scan complete · ${parts.join(" · ")}`);
      if (res.newlyPaused.length)
        toast.warning(`Auto-paused: ${res.newlyPaused.join(", ")}`, { duration: 6000 });
      refetch();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Scan failed");
    } finally {
      setScanning(false);
    }
  }

  return (
    <div className="min-h-screen bg-naturebag">
      <SiteNav />
      <main className="mx-auto max-w-5xl px-6 py-10">
        <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="flex items-center gap-3 text-3xl font-bold text-foreground">
              <Radar className="size-7 text-forest" /> Project Monitoring
            </h1>
            <p className="mt-1 max-w-2xl text-muted-foreground">
              Live NASA wildfire data is cross-checked against every project. Any project within{" "}
              <span className="font-semibold text-foreground">{data?.radiusKm ?? 50} km</span> of an
              active fire is automatically paused and its credits locked.
            </p>
          </div>
          <button
            onClick={handleScan}
            disabled={scanning}
            className="inline-flex items-center gap-2 rounded-xl bg-forest px-5 py-3 font-semibold text-white shadow-sm transition hover:bg-forest-deep disabled:opacity-60"
          >
            <Satellite className={`size-5 ${scanning ? "animate-pulse" : ""}`} />
            {scanning ? "Scanning…" : "Run satellite scan"}
          </button>
        </header>

        <div className="mb-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
          <Stat icon={<Radar className="size-5 text-forest" />} value={isLoading ? "…" : projects.length} label="Projects" />
          <Stat icon={<ShieldCheck className="size-5 text-emerald-600" />} value={isLoading ? "…" : secure} label="Secure" tone="text-emerald-600" />
          <Stat icon={<ShieldAlert className="size-5 text-alert" />} value={isLoading ? "…" : anomalies} label="Anomalies" tone="text-alert" />
          <Stat icon={<Flame className="size-5 text-amber-brand" />} value={isLoading ? "…" : (data?.fireCount ?? 0)} label="Active fires (NASA)" />
        </div>

        {isLoading ? (
          <div className="space-y-2">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="h-14 animate-pulse rounded-xl bg-white" />
            ))}
          </div>
        ) : projects.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border bg-white p-12 text-center">
            <Radar className="mx-auto size-8 text-forest" />
            <p className="mt-3 font-semibold text-foreground">No projects to monitor yet</p>
            <p className="mt-1 text-sm text-muted-foreground">Measured projects will appear here.</p>
          </div>
        ) : (
          <div className="overflow-hidden rounded-2xl border border-border bg-white">
            <div className="hidden grid-cols-12 gap-3 border-b border-border px-4 py-2.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground sm:grid">
              <div className="col-span-5">Project</div>
              <div className="col-span-3 text-right">Nearest fire</div>
              <div className="col-span-2 text-center">Integrity</div>
              <div className="col-span-2 text-right">Last scan</div>
            </div>
            {projects.map((p: any) => (
              <div
                key={p.id}
                className={`grid grid-cols-2 gap-3 border-b border-border px-4 py-3 last:border-0 sm:grid-cols-12 sm:items-center ${
                  p.disaster_status === "anomaly" ? "bg-red-50/50" : ""
                }`}
              >
                <div className="sm:col-span-5">
                  <div className="flex items-center gap-2">
                    <span>{ECO_EMOJI[p.ecosystem] ?? "🌍"}</span>
                    <span className="truncate font-semibold text-foreground">{p.name}</span>
                  </div>
                  <span className="text-xs capitalize text-muted-foreground">status: {p.status}</span>
                </div>
                <div className="text-right text-sm sm:col-span-3">
                  {p.nearestKm === null ? (
                    <span className="text-muted-foreground">no coords</span>
                  ) : (
                    <span className={p.atRisk ? "font-bold text-alert" : "text-foreground"}>
                      {p.nearestKm.toLocaleString()} km {p.atRisk && "🔥"}
                    </span>
                  )}
                </div>
                <div className="flex justify-start sm:col-span-2 sm:justify-center">
                  {p.disaster_status === "anomaly" ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-red-100 px-2.5 py-1 text-xs font-semibold text-red-700">
                      <ShieldAlert className="size-3.5" /> Anomaly
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-semibold text-emerald-700">
                      <ShieldCheck className="size-3.5" /> Secure
                    </span>
                  )}
                </div>
                <div className="flex items-center justify-end gap-1 text-xs text-muted-foreground sm:col-span-2">
                  <Clock className="size-3.5" /> {timeAgo(p.last_scan_at)}
                </div>
              </div>
            ))}
          </div>
        )}

        <p className="mt-4 flex items-center gap-2 text-xs text-muted-foreground">
          <RefreshCw className="size-3.5" />
          Data source: NASA EONET (live) · radius {data?.radiusKm ?? 50} km · re-run the scan to refresh statuses.
        </p>
      </main>
      <SiteFooter />
    </div>
  );
}

function Stat({
  icon,
  value,
  label,
  tone,
}: {
  icon: React.ReactNode;
  value: React.ReactNode;
  label: string;
  tone?: string;
}) {
  return (
    <div className="rounded-2xl border border-border bg-white p-4">
      <div className="flex items-center gap-1.5">{icon}</div>
      <div className={`mt-1 text-2xl font-bold ${tone ?? "text-foreground"}`}>{value}</div>
      <div className="text-xs text-muted-foreground">{label}</div>
    </div>
  );
}
