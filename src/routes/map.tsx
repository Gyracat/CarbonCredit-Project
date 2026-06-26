import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { getActiveFires } from "@/lib/fire-alerts.functions";
import { getProjectGeoPoints } from "@/lib/marketplace.functions";
import { SiteNav, SiteFooter } from "@/components/landing/site-chrome";
import { Flame, Leaf, Satellite, MapPin } from "lucide-react";

export const Route = createFileRoute("/map")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Live GIS Map — CarbonMaps" },
      { name: "description", content: "Live OpenStreetMap view of carbon projects and real-time NASA wildfire events." },
    ],
  }),
  component: MapPage,
});

function MapPage() {
  const fireFetcher = useServerFn(getActiveFires);
  const projectFetcher = useServerFn(getProjectGeoPoints);
  const fireQ = useQuery({
    queryKey: ["nasa-fires"],
    queryFn: () => fireFetcher(),
    staleTime: 10 * 60 * 1000,
  });
  const projQ = useQuery({
    queryKey: ["project-geo"],
    queryFn: () => projectFetcher(),
    staleTime: 5 * 60 * 1000,
  });

  const fires = (fireQ.data?.events ?? []).filter((e) => e.lat !== null && e.lng !== null);
  const projects = projQ.data ?? [];

  const [showFires, setShowFires] = useState(true);
  const [showCarbon, setShowCarbon] = useState(true);
  const [focusId, setFocusId] = useState<string>("");

  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstance = useRef<any>(null);
  const fireLayerRef = useRef<any>(null);
  const carbonLayerRef = useRef<any>(null);
  const markersRef = useRef<any[]>([]);
  const [ready, setReady] = useState(false);

  // Init map once
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const L = (await import("leaflet")).default;
      await import("leaflet/dist/leaflet.css");
      await import("leaflet.heat");
      if (cancelled || !mapRef.current || mapInstance.current) return;
      const map = L.map(mapRef.current, { worldCopyJump: true, scrollWheelZoom: true }).setView(
        [10, 20],
        2,
      );
      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: "© OpenStreetMap contributors",
        maxZoom: 18,
      }).addTo(map);
      mapInstance.current = map;
      setReady(true);
    })();
    return () => {
      cancelled = true;
      if (mapInstance.current) {
        mapInstance.current.remove();
        mapInstance.current = null;
      }
    };
  }, []);

  // Fires heatmap (red/orange) + small markers
  useEffect(() => {
    if (!ready || !mapInstance.current) return;
    (async () => {
      const L = (await import("leaflet")).default;
      const map = mapInstance.current;

      if (fireLayerRef.current) {
        map.removeLayer(fireLayerRef.current);
        fireLayerRef.current = null;
      }
      markersRef.current.forEach((m) => map.removeLayer(m));
      markersRef.current = [];

      if (!showFires || fires.length === 0) return;

      const pts = fires.map((f) => [f.lat as number, f.lng as number, 0.8] as [number, number, number]);
      fireLayerRef.current = (L as any).heatLayer(pts, {
        radius: 28,
        blur: 22,
        maxZoom: 6,
        max: 1,
        gradient: { 0.2: "#fde68a", 0.4: "#fb923c", 0.7: "#ef4444", 1.0: "#7f1d1d" },
      }).addTo(map);

      const fireIcon = L.divIcon({
        className: "",
        html: `<div style="width:10px;height:10px;border-radius:50%;background:#ef4444;border:2px solid #fff;box-shadow:0 0 6px rgba(239,68,68,.9)"></div>`,
        iconSize: [10, 10],
        iconAnchor: [5, 5],
      });
      for (const f of fires) {
        const m = L.marker([f.lat as number, f.lng as number], { icon: fireIcon })
          .addTo(map)
          .bindPopup(
            `<strong>${escapeHtml(f.title)}</strong><br/>` +
              `<span style="color:#666;font-size:12px">${new Date(f.date).toLocaleString()}</span><br/>` +
              `<a href="${f.link}" target="_blank" rel="noreferrer">Source: ${escapeHtml(f.source)}</a>`,
          );
        markersRef.current.push(m);
      }
    })();
  }, [ready, showFires, fires.length]);

  // Carbon-density heatmap (green) weighted by carbon_ton
  useEffect(() => {
    if (!ready || !mapInstance.current) return;
    (async () => {
      const L = (await import("leaflet")).default;
      const map = mapInstance.current;

      if (carbonLayerRef.current) {
        map.removeLayer(carbonLayerRef.current);
        carbonLayerRef.current = null;
      }
      if (!showCarbon || projects.length === 0) return;

      const maxC = Math.max(1, ...projects.map((p) => p.carbon_ton));
      const pts = projects.map(
        (p) => [p.lat, p.lng, Math.max(0.15, p.carbon_ton / maxC)] as [number, number, number],
      );
      carbonLayerRef.current = (L as any).heatLayer(pts, {
        radius: 38,
        blur: 30,
        maxZoom: 6,
        max: 1,
        gradient: { 0.2: "#bbf7d0", 0.4: "#4ade80", 0.7: "#16a34a", 1.0: "#14532d" },
      }).addTo(map);
    })();
  }, [ready, showCarbon, projects.length]);

  // Zoom into a project when selected from the dropdown
  useEffect(() => {
    if (!ready || !mapInstance.current || !focusId) return;
    const p = projects.find((x) => x.id === focusId);
    if (!p) return;
    mapInstance.current.flyTo([p.lat, p.lng], 9, { duration: 1.2 });
  }, [focusId, ready, projects]);

  return (
    <div className="min-h-screen bg-naturebag">
      <SiteNav />
      <section className="mx-auto max-w-7xl px-6 py-10">
        <div className="mb-6 flex items-end justify-between gap-4">
          <div>
            <h1 className="flex items-center gap-3 text-3xl font-bold text-foreground">
              <Satellite className="size-7 text-forest" /> Live GIS Heatmap
            </h1>
            <p className="mt-1 text-muted-foreground">
              OpenStreetMap tiles · NASA EONET wildfire intensity · Project carbon density — all free, no API key.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <div className="inline-flex items-center gap-2 rounded-full border border-border bg-white px-3 py-1.5">
              <MapPin className="size-4 text-forest" />
              <select
                value={focusId}
                onChange={(e) => setFocusId(e.target.value)}
                className="bg-transparent text-sm font-medium text-foreground outline-none"
              >
                <option value="">Jump to project…</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} · {p.ecosystem}
                  </option>
                ))}
              </select>
            </div>
            <button
              onClick={() => setShowFires((v) => !v)}
              className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 font-medium transition ${showFires ? "border-alert/40 bg-red-50 text-alert" : "border-border bg-white text-muted-foreground"}`}
            >
              <Flame className="size-4" /> Fire heat · {fireQ.isLoading ? "…" : fires.length}
            </button>
            <button
              onClick={() => setShowCarbon((v) => !v)}
              className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 font-medium transition ${showCarbon ? "border-forest/40 bg-emerald-50 text-forest" : "border-border bg-white text-muted-foreground"}`}
            >
              <Leaf className="size-4" /> Carbon heat · {projQ.isLoading ? "…" : projects.length}
            </button>
          </div>
        </div>
        <div className="overflow-hidden rounded-2xl border border-border bg-white shadow-sm">
          <div ref={mapRef} style={{ height: "70vh", width: "100%" }} />
          {!ready && (
            <div className="border-t border-border px-4 py-3 text-center text-sm text-muted-foreground">
              Loading map…
            </div>
          )}
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
          <Legend label="Low carbon" colors={["#bbf7d0", "#4ade80", "#16a34a", "#14532d"]} />
          <Legend label="Low fire" colors={["#fde68a", "#fb923c", "#ef4444", "#7f1d1d"]} />
          <span className="ml-auto">
          Data sources: <a className="underline" href="https://www.openstreetmap.org/" target="_blank" rel="noreferrer">OpenStreetMap</a> · <a className="underline" href="https://eonet.gsfc.nasa.gov/" target="_blank" rel="noreferrer">NASA EONET</a>
          </span>
        </div>
      </section>
      <SiteFooter />
    </div>
  );
}

function Legend({ label, colors }: { label: string; colors: string[] }) {
  return (
    <span className="inline-flex items-center gap-2">
      <span className="font-medium">{label}</span>
      <span className="flex h-2 w-32 overflow-hidden rounded-full">
        {colors.map((c, i) => (
          <span key={i} style={{ background: c, flex: 1 }} />
        ))}
      </span>
      <span className="font-medium">High</span>
    </span>
  );
}

function escapeHtml(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c] as string));
}