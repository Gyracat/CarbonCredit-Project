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
    const url =
      "https://eonet.gsfc.nasa.gov/api/v3/events?category=wildfires&status=open&days=10&limit=50";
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