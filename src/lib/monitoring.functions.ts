import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { supabaseAdmin } from "@/integrations/supabase/client.server";

/** Projects within this radius (km) of an active NASA wildfire are auto-paused. */
export const MONITOR_RADIUS_KM = 50;

type Fire = { title: string; lat: number; lng: number; source: string };

/** Great-circle distance in km (verified against known city distances). */
function haversineKm(aLat: number, aLng: number, bLat: number, bLng: number): number {
  const R = 6371;
  const dLat = ((bLat - aLat) * Math.PI) / 180;
  const dLng = ((bLng - aLng) * Math.PI) / 180;
  const s =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((aLat * Math.PI) / 180) * Math.cos((bLat * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(s));
}

async function fetchNasaFires(): Promise<Fire[]> {
  try {
    const res = await fetch(
      "https://eonet.gsfc.nasa.gov/api/v3/events?category=wildfires&status=open&days=10&limit=100",
      { headers: { accept: "application/json" } },
    );
    if (!res.ok) return [];
    const json = (await res.json()) as {
      events?: Array<{
        title: string;
        sources?: Array<{ id: string }>;
        geometry?: Array<{ coordinates: number[] }>;
      }>;
    };
    const fires: Fire[] = [];
    for (const e of json.events ?? []) {
      const last = e.geometry?.[e.geometry.length - 1];
      const [lng, lat] = last?.coordinates ?? [];
      if (typeof lat === "number" && typeof lng === "number") {
        fires.push({ title: e.title, lat, lng, source: e.sources?.[0]?.id ?? "EONET" });
      }
    }
    return fires;
  } catch {
    return [];
  }
}

function nearestFire(lat: number, lng: number, fires: Fire[]) {
  let best: { fire: Fire; km: number } | null = null;
  for (const f of fires) {
    const km = haversineKm(lat, lng, f.lat, f.lng);
    if (!best || km < best.km) best = { fire: f, km };
  }
  return best;
}

// ---------------- READ: current state (no mutation) ----------------

export const getMonitoringState = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async () => {
    const fires = await fetchNasaFires();
    const { data: projects } = await supabaseAdmin
      .from("projects")
      .select("id, name, ecosystem, lat, lng, status, disaster_status, last_scan_at")
      .order("created_at", { ascending: false });

    const rows = (projects ?? []).map((p: any) => {
      const hasCoords = typeof p.lat === "number" && typeof p.lng === "number";
      const near = hasCoords ? nearestFire(p.lat, p.lng, fires) : null;
      return {
        id: p.id,
        name: p.name,
        ecosystem: p.ecosystem,
        status: p.status,
        disaster_status: p.disaster_status,
        last_scan_at: p.last_scan_at,
        nearestKm: near ? Math.round(near.km) : null,
        atRisk: near ? near.km <= MONITOR_RADIUS_KM : false,
      };
    });

    return {
      projects: rows,
      fireCount: fires.length,
      radiusKm: MONITOR_RADIUS_KM,
      lastScan: rows.reduce<string | null>(
        (acc, r) => (r.last_scan_at && (!acc || r.last_scan_at > acc) ? r.last_scan_at : acc),
        null,
      ),
    };
  });

// ---------------- WRITE: scan → auto-pause / recover ----------------

export const runMonitoringScan = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async () => {
    const now = new Date().toISOString();
    const fires = await fetchNasaFires();

    const { data: projects } = await supabaseAdmin
      .from("projects")
      .select("id, name, lat, lng, status, disaster_status, certificate_no")
      .returns<any[]>();

    const newlyPaused: string[] = [];
    const recovered: string[] = [];
    let scanned = 0;

    for (const p of projects ?? []) {
      const hasCoords = typeof p.lat === "number" && typeof p.lng === "number";
      if (!hasCoords) continue;
      if (p.status === "rejected") continue; // never resurrect rejected projects
      scanned++;

      const near = nearestFire(p.lat as number, p.lng as number, fires);
      const atRisk = !!near && near.km <= MONITOR_RADIUS_KM;

      if (atRisk) {
        if (p.disaster_status !== "anomaly") {
          const nextStatus =
            p.status === "verified" || p.status === "monitoring" || p.status === "draft"
              ? "paused"
              : p.status;
          await supabaseAdmin
            .from("projects")
            .update({ disaster_status: "anomaly", status: nextStatus, last_scan_at: now })
            .eq("id", p.id);

          await supabaseAdmin
            .from("carbon_credits")
            .update({ status: "locked", listed: false })
            .eq("project_id", p.id)
            .eq("status", "available");

          const { data: openAlert } = await supabaseAdmin
            .from("disaster_alerts")
            .select("id")
            .eq("project_id", p.id)
            .eq("alert_type", "fire")
            .eq("resolved", false)
            .maybeSingle();
          if (!openAlert) {
            await supabaseAdmin.from("disaster_alerts").insert({
              project_id: p.id,
              alert_type: "fire",
              severity: near!.km < 20 ? "high" : "moderate",
              lat: near!.fire.lat,
              lng: near!.fire.lng,
              source: `NASA EONET · ${near!.fire.source}`,
              detected_at: now,
              resolved: false,
            });
          }
          newlyPaused.push(p.name);
        } else {
          await supabaseAdmin.from("projects").update({ last_scan_at: now }).eq("id", p.id);
        }
      } else {
        if (p.disaster_status === "anomaly") {
          const restore = p.certificate_no ? "verified" : "monitoring";
          const nextStatus = p.status === "paused" ? restore : p.status;
          await supabaseAdmin
            .from("projects")
            .update({ disaster_status: "secure", status: nextStatus, last_scan_at: now })
            .eq("id", p.id);
          await supabaseAdmin
            .from("carbon_credits")
            .update({ status: "available", listed: true })
            .eq("project_id", p.id)
            .eq("status", "locked");
          await supabaseAdmin
            .from("disaster_alerts")
            .update({ resolved: true })
            .eq("project_id", p.id)
            .eq("resolved", false);
          recovered.push(p.name);
        } else {
          await supabaseAdmin.from("projects").update({ last_scan_at: now }).eq("id", p.id);
        }
      }
    }

    return { scanned, fireCount: fires.length, radiusKm: MONITOR_RADIUS_KM, newlyPaused, recovered, at: now };
  });
