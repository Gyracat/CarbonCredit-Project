import { createServerFn } from "@tanstack/react-start";

export type FireEvent = {
  id: string;
  title: string;
  date: string;
  lat: number | null;
  lng: number | null;
  source: string;
  link: string;
};

/**
 * Fetch real wildfire events from NASA EONET (Earth Observatory Natural
 * Event Tracker). Free, no API key required.
 * Docs: https://eonet.gsfc.nasa.gov/docs/v3
 */
export const getActiveFires = createServerFn({ method: "GET" }).handler(async () => {
  try {
    // Configurable via env: EONET_DAYS (default 30) and EONET_LIMIT (default 50).
    // Clamped to EONET's supported ranges to avoid 4xx responses.
    const rawDays = Number(process.env.EONET_DAYS ?? 30);
    const rawLimit = Number(process.env.EONET_LIMIT ?? 50);
    const days = Number.isFinite(rawDays) ? Math.min(365, Math.max(1, Math.trunc(rawDays))) : 30;
    const limit = Number.isFinite(rawLimit) ? Math.min(500, Math.max(1, Math.trunc(rawLimit))) : 50;
    const url = `https://eonet.gsfc.nasa.gov/api/v3/events?category=wildfires&status=open&days=${days}&limit=${limit}`;
    const res = await fetch(url, { headers: { accept: "application/json" } });
    if (!res.ok) {
      return { events: [] as FireEvent[], error: `EONET ${res.status}` };
    }
    const json = (await res.json()) as {
      events?: Array<{
        id: string;
        title: string;
        sources?: Array<{ id: string; url: string }>;
        geometry?: Array<{ date: string; coordinates: number[] }>;
      }>;
    };
    const events: FireEvent[] = (json.events ?? []).map((e) => {
      const last = e.geometry?.[e.geometry.length - 1];
      const [lng, lat] = last?.coordinates ?? [null, null];
      return {
        id: e.id,
        title: e.title,
        date: last?.date ?? new Date().toISOString(),
        lat: typeof lat === "number" ? lat : null,
        lng: typeof lng === "number" ? lng : null,
        source: e.sources?.[0]?.id ?? "EONET",
        link: e.sources?.[0]?.url ?? "https://eonet.gsfc.nasa.gov/",
      };
    });
    return { events, error: null as string | null };
  } catch (err) {
    return { events: [] as FireEvent[], error: err instanceof Error ? err.message : "fetch failed" };
  }
});