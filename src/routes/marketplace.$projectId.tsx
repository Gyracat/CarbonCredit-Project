import { createFileRoute, Link, useNavigate, notFound } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { getProjectDetail } from "@/lib/marketplace.functions";
import { buyCredits } from "@/lib/purchases.functions";
import { SiteNav, SiteFooter } from "@/components/landing/site-chrome";
import { useAuth } from "@/lib/use-auth";
import { useWallet, connectWallet, shortAddress } from "@/lib/wallet-store";
import { toast } from "sonner";
import { ArrowLeft, CheckCircle2, MapPin, Wallet, ExternalLink } from "lucide-react";

const projectDetailQuery = (projectId: string) =>
  queryOptions({
    queryKey: ["project", projectId],
    queryFn: () => getProjectDetail({ data: { projectId } }),
  });

export const Route = createFileRoute("/marketplace/$projectId")({
  head: (ctx) => {
    const ld = ctx.loaderData as { project?: { name?: string; description?: string | null } } | undefined;
    const name = ld?.project?.name ?? "Carbon project";
    return {
      meta: [
        { title: `${name} — CarbonMaps Marketplace` },
        { name: "description", content: ld?.project?.description ?? "Verified carbon credit listing on CarbonMaps." },
      ],
    };
  },
  loader: async ({ params, context }) => {
    const data = await context.queryClient.ensureQueryData(projectDetailQuery(params.projectId));
    if (!data) throw notFound();
    return data;
  },
  component: ProjectDetailPage,
  errorComponent: ({ error }) => (
    <div className="p-12 text-center text-sm text-muted-foreground">{error.message}</div>
  ),
  notFoundComponent: () => (
    <div className="p-12 text-center">
      <p className="text-lg font-semibold">Project not found</p>
      <Link to="/marketplace" className="mt-3 inline-block text-forest underline">Back to marketplace</Link>
    </div>
  ),
});

function ProjectDetailPage() {
  const params = Route.useParams();
  const { data } = useSuspenseQuery(projectDetailQuery(params.projectId));
  const { user } = useAuth();
  const wallet = useWallet();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const buyFn = useServerFn(buyCredits);
  const [volume, setVolume] = useState(100);
  const [selectedCreditId, setSelectedCreditId] = useState<string | null>(
    data!.credits.find((c) => c.status === "available")?.id ?? null,
  );

  const project = data!.project;
  const credit = data!.credits.find((c) => c.id === selectedCreditId) ?? data!.credits[0];
  const paused = project.status === "paused";

  const mutation = useMutation({
    mutationFn: (input: { creditId: string; volume: number; walletAddress: string }) =>
      buyFn({ data: input }),
    onSuccess: (tx) => {
      toast.success(
        `Purchase confirmed: ${tx.volume_cct} CCT for ${tx.total_matic} MATIC`,
        {
          description: `tx ${tx.tx_hash.slice(0, 10)}…${tx.tx_hash.slice(-6)}`,
          action: {
            label: "View",
            onClick: () => window.open(`https://polygonscan.com/tx/${tx.tx_hash}`, "_blank"),
          },
        },
      );
      queryClient.invalidateQueries({ queryKey: ["project", params.projectId] });
      queryClient.invalidateQueries({ queryKey: ["marketplace"] });
      queryClient.invalidateQueries({ queryKey: ["my-purchases"] });
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : "Purchase failed"),
  });

  function handleBuy() {
    if (!user) {
      toast.message("Sign in to buy", { description: "You need an account to purchase credits." });
      navigate({ to: "/auth" });
      return;
    }
    if (!wallet) {
      const addr = connectWallet();
      toast.success(`Wallet connected: ${shortAddress(addr)}`);
      return;
    }
    if (!credit) return;
    mutation.mutate({ creditId: credit.id, volume, walletAddress: wallet });
  }

  const totalPrice = credit ? +(Number(credit.price_matic) * volume).toFixed(4) : 0;

  return (
    <div className="min-h-screen bg-naturebag">
      <SiteNav />
      <main className="mx-auto max-w-6xl px-6 py-10">
        <Link to="/marketplace" className="mb-6 inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-forest">
          <ArrowLeft className="size-4" /> Back to marketplace
        </Link>

        <div className="grid gap-8 lg:grid-cols-[1.4fr_1fr]">
          <section>
            <div className={`flex h-56 items-center justify-center rounded-2xl text-white ${project.banner_color ?? "bg-emerald-800"} relative overflow-hidden`}>
              <span className="absolute left-4 top-4 inline-flex items-center gap-1.5 rounded-md bg-emerald-brand px-2.5 py-1 text-xs font-bold text-white">
                <CheckCircle2 className="size-3" /> {project.status}
              </span>
              <span className="text-7xl drop-shadow">{project.cover_emoji ?? "🌲"}</span>
            </div>
            <h1 className="mt-5 text-3xl font-bold tracking-tight text-foreground">{project.name}</h1>
            <p className="mt-1 inline-flex items-center gap-1.5 text-sm text-muted-foreground">
              <MapPin className="size-3.5" /> {[project.region, project.country].filter(Boolean).join(", ") || "Location pending"}
            </p>
            <p className="mt-4 text-muted-foreground">{project.description}</p>

            <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
              <Stat label="Area" value={`${Number(project.area_ha).toLocaleString()} Ha`} />
              <Stat label="Carbon" value={`${Math.round(Number(project.carbon_ton)).toLocaleString()} tC`} />
              <Stat label="CO₂e" value={`${Math.round(Number(project.co2e_ton)).toLocaleString()} t`} />
              <Stat label="Ecosystem" value={String(project.ecosystem)} className="capitalize" />
            </div>

            {data!.credits.length > 1 && (
              <div className="mt-8">
                <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-muted-foreground">Listings</h2>
                <div className="space-y-2">
                  {data!.credits.map((c) => (
                    <button
                      key={c.id}
                      onClick={() => setSelectedCreditId(c.id)}
                      className={`flex w-full items-center justify-between rounded-xl border p-4 text-left transition ${selectedCreditId === c.id ? "border-forest bg-emerald-50" : "border-border bg-white hover:border-forest/40"}`}
                    >
                      <div>
                        <p className="font-semibold text-foreground">{c.certificate_no ?? "Listing"}</p>
                        <p className="text-xs text-muted-foreground">{c.standard ?? "Standard"} · {Number(c.remaining_cct).toLocaleString()} CCT available</p>
                      </div>
                      <span className="font-bold text-forest">{c.price_matic} MATIC</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </section>

          <aside className="space-y-4">
            <div className="rounded-2xl border border-border bg-white p-6 shadow-sm">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Buy carbon credits</p>
              {credit ? (
                <>
                  <p className="mt-1 text-2xl font-extrabold text-foreground">
                    {credit.price_matic} <span className="text-base font-medium text-muted-foreground">MATIC / CCT</span>
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {Number(credit.remaining_cct).toLocaleString()} CCT remaining · {credit.standard} · {credit.certificate_no}
                  </p>

                  <label className="mt-5 block">
                    <span className="mb-1 block text-xs font-semibold uppercase tracking-wider text-muted-foreground">Volume (CCT)</span>
                    <input
                      type="number"
                      min={1}
                      max={Number(credit.remaining_cct)}
                      value={volume}
                      onChange={(e) => setVolume(Math.max(1, Math.min(Number(credit.remaining_cct), Number(e.target.value) || 0)))}
                      className="w-full rounded-xl border border-border bg-white px-3 py-2.5 text-sm font-medium outline-none focus:border-forest"
                    />
                  </label>

                  <div className="mt-4 rounded-xl bg-naturebag p-4 text-sm">
                    <Row label={`${volume.toLocaleString()} CCT × ${credit.price_matic} MATIC`} value={`${totalPrice} MATIC`} />
                    <Row label="Network fee (sim)" value="0 MATIC" muted />
                    <div className="my-2 h-px bg-border" />
                    <Row label="Total" value={`${totalPrice} MATIC`} strong />
                  </div>

                  {paused ? (
                    <p className="mt-4 rounded-xl bg-amber-50 p-3 text-sm font-medium text-amber-700">
                      Trading is locked while this project is under disaster review.
                    </p>
                  ) : (
                    <button
                      onClick={handleBuy}
                      disabled={mutation.isPending || credit.status !== "available"}
                      className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-forest px-4 py-3 text-sm font-semibold text-white transition hover:bg-forest-deep disabled:opacity-60"
                    >
                      {mutation.isPending ? "Confirming…" : !user ? "Sign in to buy" : !wallet ? <><Wallet className="size-4" /> Connect wallet to buy</> : "Buy credits"}
                    </button>
                  )}

                  {wallet && user && (
                    <p className="mt-3 text-center text-xs text-muted-foreground">
                      From wallet <span className="font-mono">{shortAddress(wallet)}</span>
                    </p>
                  )}
                </>
              ) : (
                <p className="mt-3 text-sm text-muted-foreground">No active listings.</p>
              )}
            </div>

            <div className="rounded-2xl border border-border bg-white p-6 text-sm">
              <p className="font-semibold text-foreground">How this works</p>
              <ul className="mt-2 space-y-1 text-muted-foreground">
                <li>· Each CCT = 1 ton CO₂e</li>
                <li>· Purchases recorded on Lovable Cloud (real DB)</li>
                <li>· MATIC pricing and tx-hash are simulated for demo</li>
                <li className="inline-flex items-center gap-1">· View receipt in <Link to="/app/portfolio" className="font-medium text-forest hover:underline">Portfolio <ExternalLink className="inline size-3" /></Link></li>
              </ul>
            </div>
          </aside>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}

function Stat({ label, value, className }: { label: string; value: string; className?: string }) {
  return (
    <div className="rounded-xl border border-border bg-white p-4">
      <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{label}</p>
      <p className={`mt-1 text-lg font-bold text-foreground ${className ?? ""}`}>{value}</p>
    </div>
  );
}

function Row({ label, value, muted, strong }: { label: string; value: string; muted?: boolean; strong?: boolean }) {
  return (
    <div className={`flex items-center justify-between py-1 ${muted ? "text-muted-foreground" : ""}`}>
      <span>{label}</span>
      <span className={strong ? "font-bold text-foreground" : "font-semibold"}>{value}</span>
    </div>
  );
}