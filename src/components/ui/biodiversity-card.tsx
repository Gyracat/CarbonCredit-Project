import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Sprout, Bird, ShieldAlert, ExternalLink } from "lucide-react";
import { getBiodiversity, type Biodiversity } from "@/lib/biodiversity.functions";

/**
 * Biodiversity co-benefits for a project, powered by the free GBIF API.
 * Drop into any page that has a projectId:  <BiodiversityCard projectId={id} />
 */
export function BiodiversityCard({ projectId }: { projectId: string }) {
  const fetcher = useServerFn(getBiodiversity);
  const { data, isLoading } = useQuery<Biodiversity>({
    queryKey: ["biodiversity", projectId],
    queryFn: () => fetcher({ data: { projectId } }),
    staleTime: 60 * 60 * 1000,
  });

  return (
    <div className="rounded-2xl border border-emerald-200 bg-emerald-50/40 p-5">
      <div className="flex items-center justify-between">
        <h3 className="flex items-center gap-2 font-semibold text-forest">
          <Sprout className="size-5" /> Biodiversity co-benefits
        </h3>
        <span className="text-[11px] text-muted-foreground">≈28 km radius</span>
      </div>

      {isLoading ? (
        <div className="mt-4 grid grid-cols-3 gap-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-16 animate-pulse rounded-xl bg-white/70" />
          ))}
        </div>
      ) : !data?.hasData ? (
        <p className="mt-3 text-sm text-muted-foreground">
          No biodiversity records found near this project yet.
        </p>
      ) : (
        <>
          <div className="mt-4 grid grid-cols-3 gap-3">
            <Stat
              icon={<Bird className="size-4" />}
              value={compact(data.occurrences)}
              label="records"
            />
            <Stat
              icon={<Sprout className="size-4" />}
              value={`${data.speciesRichness}${data.speciesRichness >= 300 ? "+" : ""}`}
              label="species"
            />
            <Stat
              icon={<ShieldAlert className="size-4" />}
              value={compact(data.threatened)}
              label="IUCN-listed"
              tone={data.threatened > 0 ? "text-amber-700" : "text-forest"}
            />
          </div>

          {data.topSpecies.length > 0 && (
            <div className="mt-4">
              <p className="mb-1.5 text-xs font-medium text-muted-foreground">Frequently recorded</p>
              <div className="flex flex-wrap gap-1.5">
                {data.topSpecies.map((s) => (
                  <span
                    key={s.name}
                    className="rounded-full bg-white px-2.5 py-1 text-xs italic text-foreground ring-1 ring-emerald-100"
                    title={`${s.count.toLocaleString()} records`}
                  >
                    {s.name}
                  </span>
                ))}
              </div>
            </div>
          )}

          <a
            href="https://www.gbif.org/"
            target="_blank"
            rel="noreferrer"
            className="mt-4 inline-flex items-center gap-1 text-[11px] text-muted-foreground hover:text-forest"
          >
            Data: Global Biodiversity Information Facility (GBIF) <ExternalLink className="size-3" />
          </a>
        </>
      )}
    </div>
  );
}

function compact(n: number) {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return n.toLocaleString();
}

function Stat({
  icon,
  value,
  label,
  tone,
}: {
  icon: React.ReactNode;
  value: string;
  label: string;
  tone?: string;
}) {
  return (
    <div className="rounded-xl bg-white p-3 text-center">
      <div className="flex justify-center text-forest">{icon}</div>
      <div className={`mt-1 text-lg font-bold ${tone ?? "text-foreground"}`}>{value}</div>
      <div className="text-[11px] text-muted-foreground">{label}</div>
    </div>
  );
}
