import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Radio } from "lucide-react";
import { getVcmIndex, type VcmIndex } from "@/lib/vcm-index.functions";

const usd = (n: number) =>
  `$${n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: n < 1 ? 4 : 2 })}`;

/** Real, live voluntary-carbon-market prices aggregated from Carbonmark listings. */
export function VcmLiveIndex() {
  const fetcher = useServerFn(getVcmIndex);
  const { data, isLoading } = useQuery<VcmIndex | null>({
    queryKey: ["vcm-index"],
    queryFn: () => fetcher(),
    staleTime: 10 * 60 * 1000,
  });

  if (!isLoading && !data) return null;

  return (
    <section className="mb-6 rounded-2xl border border-border bg-white p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-foreground">Voluntary Carbon Market — live</h2>
          <p className="text-sm text-muted-foreground">
            Real order-book prices aggregated from Carbonmark listings.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-100 px-3 py-1 text-xs font-semibold text-sky-700">
          <Radio className="size-3.5" /> Live
        </span>
      </div>

      {isLoading || !data ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-20 animate-pulse rounded-xl bg-naturebag" />
          ))}
        </div>
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Cell label="Lowest offer / tCO₂e" value={data.lowest != null ? usd(data.lowest) : "—"} tone="text-forest" />
            <Cell label="Median offer / tCO₂e" value={data.median != null ? usd(data.median) : "—"} />
            <Cell label="Highest offer / tCO₂e" value={data.highest != null ? usd(data.highest) : "—"} />
            <Cell label="Live listings" value={data.listings.toLocaleString()} />
          </div>
          <p className="mt-3 text-[11px] text-muted-foreground">
            {Math.round(data.supplyTonnes).toLocaleString()} tCO₂e available · updated{" "}
            {new Date(data.updatedAt).toLocaleString()}
          </p>
        </>
      )}
    </section>
  );
}

function Cell({ label, value, tone }: { label: string; value: string; tone?: string }) {
  return (
    <div className="rounded-xl bg-naturebag p-3">
      <div className="text-[11px] text-muted-foreground">{label}</div>
      <div className={`mt-0.5 text-lg font-extrabold ${tone ?? "text-foreground"}`}>{value}</div>
    </div>
  );
}
