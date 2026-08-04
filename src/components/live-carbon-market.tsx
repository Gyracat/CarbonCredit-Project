import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Globe2, ExternalLink, Radio, Leaf } from "lucide-react";
import { getLiveMarketListings, type LiveListing } from "@/lib/live-market.functions";
import { CarbonmarkCheckout, type CarbonmarkTarget } from "@/components/carbonmark-checkout";

const CAT_EMOJI: Record<string, string> = {
  Forestry: "🌲",
  "Blue Carbon": "🌊",
  Agriculture: "🌾",
  Biochar: "🪵",
  "Renewable Energy": "⚡",
  "Energy Efficiency": "💡",
  "Waste Disposal": "♻️",
  "Industrial Processing": "🏭",
};

/**
 * Real listings from the Carbonmark voluntary carbon market (sandbox),
 * shown alongside CarbonMaps' own projects. Fails soft.
 */
export function LiveCarbonMarket() {
  const fetcher = useServerFn(getLiveMarketListings);
  const { data, isLoading } = useQuery<LiveListing[]>({
    queryKey: ["live-carbon-market", "Forestry"],
    queryFn: () => fetcher({ data: { category: "Forestry" } }),
    staleTime: 30 * 60 * 1000,
  });
  const [target, setTarget] = useState<CarbonmarkTarget | null>(null);

  if (!isLoading && (!data || data.length === 0)) return null;

  return (
    <section className="mt-12">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h2 className="flex items-center gap-2 text-2xl font-bold text-foreground">
            <Globe2 className="size-6 text-sky" /> Live Carbon Market
          </h2>
          <p className="text-sm text-muted-foreground">
            Real verified projects from the global voluntary market, via Carbonmark.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-100 px-3 py-1 text-xs font-semibold text-sky-700">
          <Radio className="size-3.5" /> Live
        </span>
      </div>

      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-32 animate-pulse rounded-2xl bg-white" />
          ))}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {(data ?? []).map((l) => (
            <div
              key={l.key}
              className="flex flex-col rounded-2xl border border-border bg-white p-5 transition hover:border-sky/40 hover:shadow-md"
            >
              <div className="flex items-start justify-between gap-2">
                <span className="text-2xl">{CAT_EMOJI[l.category ?? ""] ?? "🌍"}</span>
                <span className="inline-flex items-center gap-1 rounded-md bg-sky-100 px-2 py-0.5 text-[11px] font-bold text-sky-700">
                  <Radio className="size-3" /> Live · Carbonmark
                </span>
              </div>
              <h3 className="mt-2 line-clamp-2 font-semibold text-foreground">{l.name}</h3>
              <p className="mt-1 text-xs text-muted-foreground">
                {[l.category, l.country, l.vintage && `vintage ${l.vintage}`].filter(Boolean).join(" · ")}
              </p>
              <span className="mt-1 font-mono text-[11px] text-muted-foreground">{l.key}</span>

              <div className="mt-auto flex items-end justify-between pt-4">
                <div>
                  {l.priceUsd != null ? (
                    <>
                      <span className="block text-[11px] text-muted-foreground">from</span>
                      <span className="text-lg font-extrabold text-foreground">
                        ${l.priceUsd.toFixed(2)}
                        <span className="text-xs font-medium text-muted-foreground"> / t</span>
                      </span>
                    </>
                  ) : (
                    <span className="text-sm text-muted-foreground">Live pricing</span>
                  )}
                </div>
                <a href={l.url} target="_blank" rel="noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-sky-700 hover:underline">
                  Details <ExternalLink className="size-3" />
                </a>
              </div>

              <button
                onClick={() => setTarget({ key: l.key, name: l.name, country: l.country, category: l.category })}
                className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-forest px-4 py-2.5 text-sm font-semibold text-white hover:bg-forest-deep"
              >
                <Leaf className="size-4" /> Buy / Retire
              </button>
            </div>
          ))}
        </div>
      )}

      <p className="mt-3 text-center text-[11px] text-muted-foreground">
        Live data from Carbonmark · sandbox retirements, no real charge
      </p>

      {target && <CarbonmarkCheckout target={target} onClose={() => setTarget(null)} />}
    </section>
  );
}
