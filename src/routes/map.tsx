import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { getActiveFires } from "@/lib/fire-alerts.functions";
import { getProjectGeoPoints } from "@/lib/marketplace.functions";
import { getProjectWeather, getWeatherTileLayer } from "@/lib/weather.functions";
import { getLiveMarketListings, type LiveListing } from "@/lib/live-market.functions";
import { centroidFor, jitter } from "@/lib/country-centroids";
import { CarbonmarkCheckout, type CarbonmarkTarget } from "@/components/carbonmark-checkout";
import { SiteNav, SiteFooter } from "@/components/landing/site-chrome";
import { Flame, Leaf, Satellite, MapPin, Layers, Map as MapIcon, Globe2, CloudRain, Thermometer, Radio } from "lucide-react";

export const Route = createFileRoute("/map")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Live GIS Map — CarbonMaps" },
      {
        name: "description",
        content:
          "Interactive map of carbon projects and real-time NASA wildfire events, plotted from live data.",
      },
    ],
  }),
  component: MapPage,
});

// ---- free, no-key basemaps ----
const BASEMAPS = {
  voyager: {
    label: "Clean",
    icon: MapIcon,
    url: "https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png",
    attribution: "© OpenStreetMap · © CARTO",
    maxZoom: 20,
  },
  light: {
    label: "Minimal",
    icon: Layers,
    url: "https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png",
    attribution: "© OpenStreetMap · © CARTO",
    maxZoom: 20,
  },
  satellite: {
    label: "Satellite",
    icon: Globe2,
    url: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
    attribution: "Tiles © Esri · Source: Esri, Maxar, Earthstar Geographics",
    maxZoom: 19,
  },
} as const;
type BaseKey = keyof typeof BASEMAPS;

const ECO_COLORS: Record<string, string> = {
  forest: "#16a34a",
  mangrove: "#0d9488",
  seaweed: "#0ea5e9",
  peatland: "#d97706",
};

function ecoColor(eco: string) {
  return ECO_COLORS[eco] ?? "#16a34a";
}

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

  const weatherTileFetcher = useServerFn(getWeatherTileLayer);
  const weatherTileQ = useQuery({
    queryKey: ["weather-tiles"],
    queryFn: () => weatherTileFetcher(),
    staleTime: 10 * 60 * 1000,
  });

  // Real Carbonmark projects (fails soft to []).
  const liveFetcher = useServerFn(getLiveMarketListings);
  const liveQ = useQuery<LiveListing[]>({
    queryKey: ["carbonmark-live-map"],
    queryFn: () => liveFetcher({ data: { category: "Forestry" } }),
    staleTime: 30 * 60 * 1000,
  });
  const livePins = useMemo(() => {
    return (liveQ.data ?? [])
      .map((l) => {
        const c = centroidFor(l.country);
        if (!c) return null;
        const [dy, dx] = jitter(l.key);
        return { ...l, lat: c[0] + dy, lng: c[1] + dx };
      })
      .filter(Boolean) as (LiveListing & { lat: number; lng: number })[];
  }, [liveQ.data]);

  const fires = (fireQ.data?.events ?? []).filter((e) => e.lat !== null && e.lng !== null);
  const projects = projQ.data ?? [];

  const weatherProjectFetcher = useServerFn(getProjectWeather);
  const weatherProjectQ = useQuery({
    queryKey: ["project-weather"],
    queryFn: () =>
      weatherProjectFetcher({
        data: projects.map((p) => ({
          projectId: p.id,
          name: p.name,
          lat: p.lat,
          lng: p.lng,
        })),
      }),
    enabled: projects.length > 0,
    staleTime: 10 * 60 * 1000,
  });
  const [base, setBase] = useState<BaseKey>("voyager");
  const [showFires, setShowFires] = useState(true);
  const [showHeat, setShowHeat] = useState(true);
  const [showProjects, setShowProjects] = useState(true);
  const [showPrecip, setShowPrecip] = useState(false);
  const [showTemp, setShowTemp] = useState(false);
  const [showLive, setShowLive] = useState(false);
  const [cmTarget, setCmTarget] = useState<CarbonmarkTarget | null>(null);
  const [focusId, setFocusId] = useState<string>("");

  const totalCarbon = useMemo(
    () => projects.reduce((s, p) => s + (p.carbon_ton || 0), 0),
    [projects],
  );

  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstance = useRef<any>(null);
  const baseLayerRef = useRef<any>(null);
  const heatLayerRef = useRef<any>(null);
  const fireLayerRef = useRef<any>(null);
  const fireMarkersRef = useRef<any[]>([]);
  const projLayerRef = useRef<any>(null);
  const liveLayerRef = useRef<any>(null);
  const precipLayerRef = useRef<any>(null);
  const tempLayerRef = useRef<any>(null);
  const fittedRef = useRef(false);
  const [ready, setReady] = useState(false);

  // ---- init map once ----
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const L = (await import("leaflet")).default;
      await import("leaflet/dist/leaflet.css");
      await import("leaflet.heat");
      if (cancelled || !mapRef.current || mapInstance.current) return;
      const map = L.map(mapRef.current, {
        worldCopyJump: true,
        scrollWheelZoom: true,
        zoomControl: true,
        minZoom: 2,
      }).setView([10, 20], 3);
      const b = BASEMAPS.voyager;
      baseLayerRef.current = L.tileLayer(b.url, {
        attribution: b.attribution,
        maxZoom: b.maxZoom,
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

  // ---- swap basemap ----
  useEffect(() => {
    if (!ready || !mapInstance.current) return;
    (async () => {
      const L = (await import("leaflet")).default;
      const map = mapInstance.current;
      if (baseLayerRef.current) map.removeLayer(baseLayerRef.current);
      const b = BASEMAPS[base];
      baseLayerRef.current = L.tileLayer(b.url, {
        attribution: b.attribution,
        maxZoom: b.maxZoom,
      }).addTo(map);
      if (typeof baseLayerRef.current.bringToBack === "function") {
        baseLayerRef.current.bringToBack();
      }
    })();
  }, [base, ready]);

  // ---- fit to project data once ----
  useEffect(() => {
    if (!ready || fittedRef.current || projects.length === 0 || !mapInstance.current) return;
    (async () => {
      const L = (await import("leaflet")).default;
      const bounds = L.latLngBounds(projects.map((p) => [p.lat, p.lng] as [number, number]));
      mapInstance.current.fitBounds(bounds.pad(0.35), { maxZoom: 6 });
      fittedRef.current = true;
    })();
  }, [ready, projects.length]);

  // ---- carbon heat underlay (green) ----
  useEffect(() => {
    if (!ready || !mapInstance.current) return;
    (async () => {
      const L = (await import("leaflet")).default;
      const map = mapInstance.current;
      if (heatLayerRef.current) {
        map.removeLayer(heatLayerRef.current);
        heatLayerRef.current = null;
      }
      if (!showHeat || projects.length === 0) return;
      const maxC = Math.max(1, ...projects.map((p) => p.carbon_ton));
      const pts = projects.map(
        (p) => [p.lat, p.lng, Math.max(0.25, p.carbon_ton / maxC)] as [number, number, number],
      );
      heatLayerRef.current = (L as any)
        .heatLayer(pts, {
          radius: 48,
          blur: 34,
          minOpacity: 0.35,
          maxZoom: 8,
          max: 1,
          gradient: { 0.1: "#4ade80", 0.35: "#a3e635", 0.55: "#facc15", 0.75: "#f97316", 1.0: "#dc2626" },
        })
        .addTo(map);
      if (typeof heatLayerRef.current.bringToBack === "function") {
        heatLayerRef.current.bringToBack();
      }
      if (typeof baseLayerRef.current?.bringToBack === "function") {
        baseLayerRef.current.bringToBack();
      }
    })();
  }, [ready, showHeat, projects.length]);

  // ---- fire heat (red/orange) + glowing markers ----
  useEffect(() => {
    if (!ready || !mapInstance.current) return;
    (async () => {
      const L = (await import("leaflet")).default;
      const map = mapInstance.current;
      if (fireLayerRef.current) {
        map.removeLayer(fireLayerRef.current);
        fireLayerRef.current = null;
      }
      fireMarkersRef.current.forEach((m) => map.removeLayer(m));
      fireMarkersRef.current = [];
      if (!showFires || fires.length === 0) return;

      const pts = fires.map((f) => [f.lat as number, f.lng as number, 0.85] as [number, number, number]);
      fireLayerRef.current = (L as any)
        .heatLayer(pts, {
          radius: 26,
          blur: 20,
          minOpacity: 0.4,
          maxZoom: 7,
          max: 1,
          gradient: { 0.2: "#fef08a", 0.45: "#fb923c", 0.7: "#ef4444", 1.0: "#991b1b" },
        })
        .addTo(map);

      const fireIcon = L.divIcon({
        className: "",
        html: `<span style="display:block;width:12px;height:12px;border-radius:50%;background:#ef4444;border:2px solid #fff;box-shadow:0 0 0 4px rgba(239,68,68,.25),0 0 10px rgba(239,68,68,.9)"></span>`,
        iconSize: [12, 12],
        iconAnchor: [6, 6],
      });
      for (const f of fires) {
        const m = L.marker([f.lat as number, f.lng as number], { icon: fireIcon })
          .addTo(map)
          .bindPopup(
            `<div style="font-family:system-ui;min-width:180px">
               <div style="font-weight:700;color:#991b1b">🔥 ${escapeHtml(f.title)}</div>
               <div style="color:#6b7280;font-size:12px;margin-top:2px">${new Date(f.date).toLocaleString()}</div>
               <a href="${f.link}" target="_blank" rel="noreferrer" style="font-size:12px;color:#0ea5e9">Source: ${escapeHtml(f.source)}</a>
             </div>`,
          );
        fireMarkersRef.current.push(m);
      }
    })();
  }, [ready, showFires, fires.length]);

  // ---- project circle markers (color=ecosystem, size=carbon, ring=status) ----
  useEffect(() => {
    if (!ready || !mapInstance.current) return;
    (async () => {
      const L = (await import("leaflet")).default;
      const map = mapInstance.current;
      if (projLayerRef.current) {
        map.removeLayer(projLayerRef.current);
        projLayerRef.current = null;
      }
      if (!showProjects || projects.length === 0) return;

      const maxC = Math.max(1, ...projects.map((p) => p.carbon_ton));
      const group = L.layerGroup();
      for (const p of projects) {
        const scale = 0.85 + Math.sqrt(p.carbon_ton / maxC) * 0.75; // 0.85–1.6
        const w = Math.round(34 * scale);
        const h = Math.round(46 * scale);
        const fill = ecoColor(p.ecosystem);
        const ring =
          p.status === "paused" ? "#dc2626" : p.status === "verified" ? "#059669" : "#ffffff";
        const pin = L.divIcon({
          className: "",
          html: `
            <div style="position:relative;width:${w}px;height:${h}px;filter:drop-shadow(0 3px 4px rgba(0,0,0,.35))">
              <svg viewBox="0 0 24 32" width="${w}" height="${h}" xmlns="http://www.w3.org/2000/svg">
                <path d="M12 0C5.4 0 0 5.3 0 11.9 0 20.6 12 32 12 32s12-11.4 12-20.1C24 5.3 18.6 0 12 0z" fill="${fill}" stroke="${ring}" stroke-width="2"/>
                <circle cx="12" cy="11.5" r="7.6" fill="rgba(255,255,255,0.95)"/>
              </svg>
              <span style="position:absolute;top:0;left:0;width:${w}px;height:${Math.round(
                h * 0.72,
              )}px;display:flex;align-items:center;justify-content:center;font-family:system-ui;font-weight:800;font-size:${Math.round(
                9 * scale,
              )}px;color:${fill};letter-spacing:-0.5px">CO₂</span>
            </div>`,
          iconSize: [w, h],
          iconAnchor: [w / 2, h],
          popupAnchor: [0, -h + 6],
        });
        const marker = L.marker([p.lat, p.lng], { icon: pin, title: p.name }).bindPopup(
          `<div style="font-family:system-ui;min-width:200px">
             <div style="font-weight:700;color:#111827">${escapeHtml(p.name)}</div>
             <div style="display:inline-block;margin-top:4px;padding:1px 8px;border-radius:999px;background:${fill}22;color:${fill};font-size:11px;font-weight:600;text-transform:capitalize">${escapeHtml(p.ecosystem)}</div>
             <div style="margin-top:8px;font-size:13px;color:#374151">
               <div>Area: <b>${p.area_ha.toLocaleString()}</b> ha</div>
               <div>Carbon: <b>${Math.round(p.carbon_ton).toLocaleString()}</b> tC</div>
               <div>Status: <b style="text-transform:capitalize;color:${p.status === "paused" ? "#dc2626" : p.status === "verified" ? "#059669" : "#6b7280"}">${escapeHtml(p.status)}</b></div>
             </div>
           </div>`,
        );
        group.addLayer(marker);
      }
      group.addTo(map);
      projLayerRef.current = group;
    })();
  }, [ready, showProjects, projects.length]);

  // ---- weather overlay layers (precipitation / temperature) ----
  // ---- Carbonmark live pins (country centroid + jitter) ----
  useEffect(() => {
    if (!ready || !mapInstance.current) return;
    (async () => {
      const L = (await import("leaflet")).default;
      const map = mapInstance.current;
      if (liveLayerRef.current) {
        map.removeLayer(liveLayerRef.current);
        liveLayerRef.current = null;
      }
      if (!showLive || livePins.length === 0) return;
      const group = L.layerGroup();
      for (const p of livePins) {
        const icon = L.divIcon({
          className: "",
          html: `<div style="width:26px;height:34px;filter:drop-shadow(0 3px 4px rgba(0,0,0,.35))">
            <svg viewBox="0 0 24 32" width="26" height="34" xmlns="http://www.w3.org/2000/svg">
              <path d="M12 0C5.4 0 0 5.3 0 11.9 0 20.6 12 32 12 32s12-11.4 12-20.1C24 5.3 18.6 0 12 0z" fill="#7c3aed" stroke="#ffffff" stroke-width="2"/>
              <circle cx="12" cy="11.5" r="5" fill="#ffffff"/>
            </svg>
          </div>`,
          iconSize: [26, 34],
          iconAnchor: [13, 34],
          popupAnchor: [0, -30],
        });
        const priceLine =
          p.priceUsd != null ? `$${p.priceUsd.toFixed(2)} / tCO₂e` : "Live pricing at checkout";
        const btnId = `cm-buy-${p.key.replace(/[^a-zA-Z0-9-]/g, "")}`;
        const marker = L.marker([p.lat, p.lng], { icon, title: p.name }).bindPopup(
          `<div style="font-family:system-ui;min-width:210px">
             <div style="display:inline-block;padding:1px 8px;border-radius:999px;background:#ede9fe;color:#6d28d9;font-size:11px;font-weight:700">Carbonmark · live</div>
             <div style="font-weight:700;color:#111827;margin-top:6px">${escapeHtml(p.name)}</div>
             <div style="color:#6b7280;font-size:12px;margin-top:2px">${escapeHtml([p.category, p.country].filter(Boolean).join(" · "))}</div>
             <div style="margin-top:6px;font-size:13px;color:#111827"><b>${escapeHtml(priceLine)}</b></div>
             <button id="${btnId}" style="margin-top:10px;width:100%;padding:8px 12px;border:0;border-radius:10px;background:#166534;color:#fff;font-weight:600;font-size:13px;cursor:pointer">Buy / Retire</button>
           </div>`,
        );
        marker.on("popupopen", () => {
          const el = document.getElementById(btnId);
          if (el)
            el.onclick = () =>
              setCmTarget({ key: p.key, name: p.name, country: p.country, category: p.category });
        });
        group.addLayer(marker);
      }
      group.addTo(map);
      liveLayerRef.current = group;
    })();
  }, [ready, showLive, livePins]);

  // ---- weather overlay layers (precipitation / temperature) ----
  useEffect(() => {
    if (!ready || !mapInstance.current || !weatherTileQ.data?.enabled) return;
    (async () => {
      const L = (await import("leaflet")).default;
      const map = mapInstance.current;
      if (precipLayerRef.current) {
        map.removeLayer(precipLayerRef.current);
        precipLayerRef.current = null;
      }
      if (tempLayerRef.current) {
        map.removeLayer(tempLayerRef.current);
        tempLayerRef.current = null;
      }
      if (showPrecip && weatherTileQ.data.precipitation) {
        precipLayerRef.current = L.tileLayer(weatherTileQ.data.precipitation, {
          attribution: weatherTileQ.data.attribution,
          opacity: 0.65,
          maxZoom: 18,
        }).addTo(map);
      }
      if (showTemp && weatherTileQ.data.temperature) {
        tempLayerRef.current = L.tileLayer(weatherTileQ.data.temperature, {
          attribution: weatherTileQ.data.attribution,
          opacity: 0.55,
          maxZoom: 18,
        }).addTo(map);
      }
    })();
  }, [ready, showPrecip, showTemp, weatherTileQ.data]);

  // ---- fly to a selected project (DB or Carbonmark live) ----
  useEffect(() => {
    if (!ready || !mapInstance.current || !focusId) return;
    if (focusId.startsWith("cm-")) {
      const key = focusId.slice(3);
      const p = livePins.find((x) => x.key === key);
      if (p) mapInstance.current.flyTo([p.lat, p.lng], 7, { duration: 1.2 });
      return;
    }
    const p = projects.find((x) => x.id === focusId);
    if (!p) return;
    mapInstance.current.flyTo([p.lat, p.lng], 9, { duration: 1.2 });
  }, [focusId, ready, projects, livePins]);

  return (
    <div className="min-h-screen bg-naturebag">
      <SiteNav />
      <section className="mx-auto max-w-7xl px-6 py-8">
        {/* header + stats */}
        <div className="mb-5">
          <h1 className="flex items-center gap-3 text-3xl font-bold text-foreground">
            <Satellite className="size-7 text-forest" /> Live GIS Map
          </h1>
          <p className="mt-1 text-muted-foreground">
            Live carbon projects and active fire events.
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <StatChip color="text-forest" label="Projects" value={projQ.isLoading ? "…" : projects.length.toLocaleString()} />
            <StatChip color="text-emerald-600" label="Total carbon" value={projQ.isLoading ? "…" : `${Math.round(totalCarbon).toLocaleString()} tC`} />
            <StatChip color="text-alert" label="Active fires (10d)" value={fireQ.isLoading ? "…" : fires.length.toLocaleString()} />
            <StatChip color="text-sky" label="Weather" value={weatherTileQ.data?.enabled ? "Live" : "API key needed"} />
          </div>
        </div>

        {/* controls */}
        <div className="mb-3 flex flex-wrap items-center gap-2">
          {/* basemap segmented */}
          <div className="inline-flex overflow-hidden rounded-full border border-border bg-white">
            {(Object.keys(BASEMAPS) as BaseKey[]).map((k) => {
              const B = BASEMAPS[k];
              const Icon = B.icon;
              const active = base === k;
              return (
                <button
                  key={k}
                  onClick={() => setBase(k)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-sm font-medium transition ${
                    active ? "bg-forest text-white" : "text-muted-foreground hover:bg-naturebag"
                  }`}
                >
                  <Icon className="size-4" /> {B.label}
                </button>
              );
            })}
          </div>

          <div className="inline-flex items-center gap-2 rounded-full border border-border bg-white px-3 py-1.5">
            <MapPin className="size-4 text-forest" />
            <select
              value={focusId}
              onChange={(e) => setFocusId(e.target.value)}
              className="bg-transparent text-sm font-medium text-foreground outline-none"
            >
              <option value="">Jump to project…</option>
              <optgroup label="CarbonMaps projects">
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} · {p.ecosystem}
                  </option>
                ))}
              </optgroup>
              {livePins.length > 0 && (
                <optgroup label="Carbonmark (live)">
                  {livePins.map((p) => (
                    <option key={p.key} value={`cm-${p.key}`}>
                      {p.name} · {p.country ?? "Global"}
                    </option>
                  ))}
                </optgroup>
              )}
            </select>
          </div>

          <div className="ml-auto flex flex-wrap gap-2">
            <Toggle on={showProjects} onClick={() => setShowProjects((v) => !v)} tone="forest">
              <Leaf className="size-4" /> Projects · {projects.length}
            </Toggle>
            <Toggle on={showHeat} onClick={() => setShowHeat((v) => !v)} tone="forest">
              <Leaf className="size-4" /> Carbon heat
            </Toggle>
            <Toggle on={showFires} onClick={() => setShowFires((v) => !v)} tone="alert">
              <Flame className="size-4" /> Fire heat · {fires.length}
            </Toggle>
            {livePins.length > 0 && (
              <Toggle on={showLive} onClick={() => setShowLive((v) => !v)} tone="sky">
                <Radio className="size-4" /> Carbonmark (live) · {livePins.length}
              </Toggle>
            )}
            {weatherTileQ.data?.enabled && (
              <>
                <Toggle on={showPrecip} onClick={() => setShowPrecip((v) => !v)} tone="sky">
                  <CloudRain className="size-4" /> Rain
                </Toggle>
                <Toggle on={showTemp} onClick={() => setShowTemp((v) => !v)} tone="sky">
                  <Thermometer className="size-4" /> Temp
                </Toggle>
              </>
            )}
          </div>
        </div>

        {/* map + floating legend */}
        <div className="relative overflow-hidden rounded-2xl border border-border bg-white shadow-sm">
          <div ref={mapRef} style={{ height: "72vh", width: "100%" }} />
          {!ready && (
            <div className="absolute inset-0 flex items-center justify-center bg-white/70 text-sm text-muted-foreground">
              Loading map…
            </div>
          )}

          {/* legend card */}
          <div className="pointer-events-none absolute bottom-4 left-4 z-[500] rounded-xl border border-border bg-white/95 p-3 shadow-lg backdrop-blur">
            <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
              CO₂ Projects
            </p>
            <div className="grid grid-cols-2 gap-x-4 gap-y-1.5">
              {Object.entries(ECO_COLORS).map(([k, c]) => (
                <span key={k} className="flex items-center gap-1.5 text-xs capitalize text-foreground">
                  <span
                    className="inline-block size-3 rounded-full"
                    style={{ background: c, boxShadow: `0 0 0 2px ${c}33` }}
                  />
                  {k}
                </span>
              ))}
            </div>
            <div className="mt-2 border-t border-border pt-2">
              <span className="flex items-center gap-1.5 text-xs text-foreground">
                <span className="inline-block size-3 rounded-full ring-2 ring-red-500" style={{ background: "#e5e7eb" }} /> Paused (disaster)
              </span>
              {showLive && (
                <span className="mt-1 flex items-center gap-1.5 text-xs text-foreground">
                  <span className="inline-block size-3 rounded-full" style={{ background: "#7c3aed" }} /> Carbonmark (live)
                </span>
              )}
              <p className="mt-1 text-[11px] text-muted-foreground">Pin size = carbon volume</p>
            </div>
          </div>

          {/* weather card for focused project */}
          <ProjectWeatherCard focusId={focusId} projects={projects} weather={weatherProjectQ.data} />
        </div>

        {cmTarget && <CarbonmarkCheckout target={cmTarget} onClose={() => setCmTarget(null)} />}

        <div className="mt-4 flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
          <LegendBar label="Carbon" colors={["#4ade80", "#a3e635", "#facc15", "#f97316", "#dc2626"]} />
          <LegendBar label="Fire" colors={["#fef08a", "#fb923c", "#ef4444", "#991b1b"]} />
          <span className="ml-auto">
            Data: <a className="underline" href="https://carto.com/basemaps/" target="_blank" rel="noreferrer">CARTO</a> ·{" "}
            <a className="underline" href="https://www.esri.com/" target="_blank" rel="noreferrer">Esri</a> ·{" "}
            <a className="underline" href="https://eonet.gsfc.nasa.gov/" target="_blank" rel="noreferrer">NASA EONET</a> ·{" "}
            <a className="underline" href="https://openweathermap.org/" target="_blank" rel="noreferrer">OpenWeather</a>
          </span>
        </div>
      </section>
      <SiteFooter />
    </div>
  );
}

function StatChip({ color, label, value }: { color: string; label: string; value: string }) {
  return (
    <div className="rounded-xl border border-border bg-white px-4 py-2">
      <div className={`text-lg font-bold ${color}`}>{value}</div>
      <div className="text-[11px] text-muted-foreground">{label}</div>
    </div>
  );
}

function Toggle({
  on,
  onClick,
  tone,
  children,
}: {
  on: boolean;
  onClick: () => void;
  tone: "forest" | "alert" | "sky";
  children: React.ReactNode;
}) {
  const onCls =
    tone === "forest"
      ? "border-forest/40 bg-emerald-50 text-forest"
      : tone === "sky"
      ? "border-sky/40 bg-sky-50 text-sky"
      : "border-alert/40 bg-red-50 text-alert";
  return (
    <button
      onClick={onClick}
      className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-sm font-medium transition ${
        on ? onCls : "border-border bg-white text-muted-foreground"
      }`}
    >
      {children}
    </button>
  );
}

function LegendBar({ label, colors }: { label: string; colors: string[] }) {
  return (
    <span className="inline-flex items-center gap-2">
      <span className="font-medium">{label} low</span>
      <span className="flex h-2 w-28 overflow-hidden rounded-full">
        {colors.map((c, i) => (
          <span key={i} style={{ background: c, flex: 1 }} />
        ))}
      </span>
      <span className="font-medium">high</span>
    </span>
  );
}

function ProjectWeatherCard({
  focusId,
  projects,
  weather,
}: {
  focusId: string;
  projects: { id: string; name: string; lat: number; lng: number }[];
  weather: { enabled: boolean; projects: Array<{ projectId: string; name: string; tempC: number | null; humidity: number | null; windSpeed: number | null; condition: string | null; icon: string | null }>; error: string | null } | undefined;
}) {
  if (!focusId || !weather?.enabled) return null;
  const p = projects.find((x) => x.id === focusId);
  const w = weather.projects.find((x) => x.projectId === focusId);
  if (!p || !w || w.tempC === null) return null;
  return (
    <div className="absolute right-4 top-4 z-[500] max-w-[220px] rounded-xl border border-border bg-white/95 p-3 shadow-lg backdrop-blur">
      <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">Current weather</p>
      <p className="mt-1 text-sm font-semibold text-foreground">{p.name}</p>
      <div className="mt-2 flex items-center gap-2">
        {w.icon && <img src={`https://openweathermap.org/img/wn/${w.icon}.png`} alt={w.condition ?? ""} className="size-8" />}
        <div>
          <p className="text-xl font-bold text-sky">{w.tempC}°C</p>
          <p className="text-xs text-muted-foreground">{w.condition}</p>
        </div>
      </div>
      <div className="mt-2 grid grid-cols-2 gap-2 text-xs text-muted-foreground">
        <span>💧 {w.humidity ?? "—"}%</span>
        <span>💨 {w.windSpeed ?? "—"} m/s</span>
      </div>
    </div>
  );
}

function escapeHtml(s: string) {
  return s.replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c] as string),
  );
}
