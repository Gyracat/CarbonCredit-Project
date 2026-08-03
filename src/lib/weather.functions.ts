import { createServerFn } from "@tanstack/react-start";

type OpenWeatherCurrent = {
  main?: {
    temp?: number;
    feels_like?: number;
    humidity?: number;
    pressure?: number;
  };
  wind?: { speed?: number; deg?: number };
  weather?: Array<{ main?: string; description?: string; icon?: string }>;
  clouds?: { all?: number };
  dt?: number;
  name?: string;
};

type ProjectWeather = {
  projectId: string;
  name: string;
  lat: number;
  lng: number;
  tempC: number | null;
  humidity: number | null;
  windSpeed: number | null;
  condition: string | null;
  icon: string | null;
  updatedAt: string;
};

let cache: { data: ProjectWeather[]; fetchedAt: number } | null = null;

/**
 * Fetch current weather for a list of project coordinates using OpenWeatherMap.
 * Free tier requires an API key. Caches results to avoid rate limits.
 */
export const getProjectWeather = createServerFn({ method: "POST" })
  .inputValidator((input: { projectId: string; lat: number; lng: number; name: string }[]) => input)
  .handler(async ({ data }) => {
    const key = process.env.OPENWEATHER_API_KEY || "aac0879061c18d4fdd42485219ed1501";
    if (!key) {
      return { enabled: false, projects: [] as ProjectWeather[], error: "OpenWeather API key not configured" };
    }

    const ttlMinutes = Number(process.env.OPENWEATHER_CACHE_TTL_MINUTES ?? 30);
    const ttlMs = Number.isFinite(ttlMinutes) ? Math.max(1, ttlMinutes) * 60_000 : 30 * 60_000;

    if (cache && cache.fetchedAt && Date.now() - cache.fetchedAt < ttlMs) {
      return { enabled: true, projects: cache.data, error: null };
    }

    try {
      const results = await Promise.all(
        data.map(async (p) => {
          try {
            const url = new URL("https://api.openweathermap.org/data/2.5/weather");
            url.searchParams.set("lat", String(p.lat));
            url.searchParams.set("lon", String(p.lng));
            url.searchParams.set("appid", key);
            url.searchParams.set("units", "metric");
            const res = await fetch(url.toString(), { headers: { accept: "application/json" } });
            if (!res.ok) {
              return {
                projectId: p.projectId,
                name: p.name,
                lat: p.lat,
                lng: p.lng,
                tempC: null,
                humidity: null,
                windSpeed: null,
                condition: null,
                icon: null,
                updatedAt: new Date().toISOString(),
              } as ProjectWeather;
            }
            const json = (await res.json()) as OpenWeatherCurrent;
            return {
              projectId: p.projectId,
              name: p.name,
              lat: p.lat,
              lng: p.lng,
              tempC: json.main?.temp ?? null,
              humidity: json.main?.humidity ?? null,
              windSpeed: json.wind?.speed ?? null,
              condition: json.weather?.[0]?.main ?? null,
              icon: json.weather?.[0]?.icon ?? null,
              updatedAt: new Date().toISOString(),
            } as ProjectWeather;
          } catch (err) {
            console.error("[Weather] fetch error for project", p.projectId, err);
            return {
              projectId: p.projectId,
              name: p.name,
              lat: p.lat,
              lng: p.lng,
              tempC: null,
              humidity: null,
              windSpeed: null,
              condition: null,
              icon: null,
              updatedAt: new Date().toISOString(),
            } as ProjectWeather;
          }
        }),
      );
      cache = { data: results, fetchedAt: Date.now() };
      return { enabled: true, projects: results, error: null };
    } catch (err) {
      console.error("[Weather] batch error:", err);
      return { enabled: false, projects: [] as ProjectWeather[], error: "Unable to load weather data" };
    }
  });

/**
 * Return the OpenWeatherMap tile layer URLs for precipitation and temperature.
 */
export const getWeatherTileLayer = createServerFn({ method: "GET" }).handler(async () => {
  const key = process.env.OPENWEATHER_API_KEY || "aac0879061c18d4fdd42485219ed1501";
  if (!key) {
    return { enabled: false, precipitation: null, temperature: null, error: "OpenWeather API key not configured" };
  }
  return {
    enabled: true,
    precipitation: `https://tile.openweathermap.org/map/precipitation_new/{z}/{x}/{y}.png?appid=${key}`,
    temperature: `https://tile.openweathermap.org/map/temp_new/{z}/{x}/{y}.png?appid=${key}`,
    attribution: "Weather data © OpenWeatherMap",
    error: null,
  };
});
