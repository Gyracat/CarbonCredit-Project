import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { getActiveFires } from "@/lib/fire-alerts.functions";
import { SiteNav, SiteFooter } from "@/components/landing/site-chrome";
import { Flame, MapPin, Satellite } from "lucide-react";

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
  const fetcher = useServerFn(getActiveFires);
  const { data, isLoading } = useQuery({
    queryKey: ["nasa-fires"],
    queryFn: () => fetcher(),
    staleTime: 10 * 60 * 1000,
  });
  const fires = (data?.events ?? []).filter((e) => e.lat !== null && e.lng !== null);

  const mapRef = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    let map: any;
    (async () => {
      const L = (await import("leaflet")).default;
      await import("leaflet/dist/leaflet.css");
      if (cancelled || !mapRef.current) return;
      map = L.map(mapRef.current, { worldCopyJump: true }).setView([10, 20], 2);
      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: "© OpenStreetMap contributors",
        maxZoom: 18,
      }).addTo(map);

      const fireIcon = L.divIcon({
        className: "",
        html: `<div style="width:14px;height:14px;border-radius:50%;background:#ef4444;border:2px solid #fff;box-shadow:0 0 8px rgba(239,68,68,.8)"></div>`,
        iconSize: [14, 14],
        iconAnchor: [7, 7],
      });

      for (const f of fires) {
        L.marker([f.lat as number, f.lng as number], { icon: fireIcon })
          .addTo(map)
          .bindPopup(
            `<strong>${escapeHtml(f.title)}</strong><br/>` +
              `<span style="color:#666;font-size:12px">${new Date(f.date).toLocaleString()}</span><br/>` +
              `<a href="${f.link}" target="_blank" rel="noreferrer">Source: ${escapeHtml(f.source)}</a>`,
          );
      }
      setReady(true);
    })();
    return () => {
      cancelled = true;
      if (map) map.remove();
    };
  }, [fires.length]);

  return (
    <div className="min-h-screen bg-naturebag">
      <SiteNav />
      <section className="mx-auto max-w-7xl px-6 py-10">
        <div className="mb-6 flex items-end justify-between gap-4">
          <div>
            <h1 className="flex items-center gap-3 text-3xl font-bold text-foreground">
              <Satellite className="size-7 text-forest" /> Live GIS Map
            </h1>
            <p className="mt-1 text-muted-foreground">
              OpenStreetMap tiles · NASA EONET wildfire events (last 10 days) — free, no API key.
            </p>
          </div>
          <div className="flex items-center gap-4 text-sm">
            <span className="inline-flex items-center gap-2"><Flame className="size-4 text-alert" /> {isLoading ? "…" : fires.length} fires</span>
            <span className="inline-flex items-center gap-2"><MapPin className="size-4 text-forest" /> OSM tiles</span>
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
        <p className="mt-4 text-xs text-muted-foreground">
          Data sources: <a className="underline" href="https://www.openstreetmap.org/" target="_blank" rel="noreferrer">OpenStreetMap</a> · <a className="underline" href="https://eonet.gsfc.nasa.gov/" target="_blank" rel="noreferrer">NASA EONET</a>
        </p>
      </section>
      <SiteFooter />
    </div>
  );
}

function escapeHtml(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c] as string));
}