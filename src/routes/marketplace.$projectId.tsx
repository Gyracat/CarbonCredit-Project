import { createFileRoute, Link, useNavigate, notFound } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { getProjectDetail } from "@/lib/marketplace.functions";
import { buyCredits } from "@/lib/purchases.functions";
import { SiteNav, SiteFooter } from "@/components/landing/site-chrome";
import { BiodiversityCard } from "@/components/ui/biodiversity-card";
import { useAuth } from "@/lib/use-auth";
import { toast } from "sonner";
import { ArrowLeft, CheckCircle2, MapPin, CreditCard, Apple, Lock, ExternalLink } from "lucide-react";

// Display each "MATIC" unit as USD for this demo. Stripe / Apple Pay charging
// will be wired up once a Stripe secret is provided.
const USD_PER_UNIT = 1;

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
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const buyFn = useServerFn(buyCredits);
  const [volume, setVolume] = useState(100);
  const [selectedCreditId, setSelectedCreditId] = useState<string | null>(
    data!.credits.find((c) => c.status === "available")?.id ?? null,
  );
  const [method, setMethod] = useState<"card" | "apple" | "google">("card");
  const [cardNumber, setCardNumber] = useState("4242 4242 4242 4242");
  const [cardExp, setCardExp] = useState("12 / 28");
  const [cardCvc, setCardCvc] = useState("123");

  const project = data!.project;
  const credit = data!.credits.find((c) => c.id === selectedCreditId) ?? data!.credits[0];
  const paused = project.status === "paused";

  const mutation = useMutation({
    mutationFn: (input: { creditId: string; volume: number; walletAddress: string }) =>
      buyFn({ data: input }),
    onSuccess: (tx) => {
      const usd = (Number(tx.total_matic) * USD_PER_UNIT).toFixed(2);
      toast.success(
        `Payment confirmed: ${tx.volume_cct} CCT for $${usd}`,
        {
          description: `Receipt #${tx.tx_hash.slice(2, 10).toUpperCase()}`,
        },
      );
      queryClient.invalidateQueries({ queryKey: ["project", params.projectId] });
      queryClient.invalidateQueries({ queryKey: ["marketplace"] });
      queryClient.invalidateQueries({ queryKey: ["my-purchases"] });
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : "Payment failed"),
  });

  function handleBuy() {
    if (!user) {
      toast.message("Sign in to buy", { description: "You need an account to purchase credits." });
      navigate({ to: "/auth" });
      return;
    }
    if (!credit) return;
    // Synthesize a payment reference; backend column is reused as payment_ref.
    const ref =
      method === "apple"
        ? `applepay_${Date.now()}`
        : method === "google"
          ? `gpay_${Date.now()}`
          : `card_${cardNumber.replace(/\s/g, "").slice(-4)}_${Date.now()}`;
    mutation.mutate({ creditId: credit.id, volume, walletAddress: ref });
  }

  const totalUsd = credit ? +(Number(credit.price_matic) * volume * USD_PER_UNIT).toFixed(2) : 0;
  const unitUsd = credit ? +(Number(credit.price_matic) * USD_PER_UNIT).toFixed(2) : 0;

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
            <div className="mt-5">
              <BiodiversityCard projectId={params.projectId} />
            </div>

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
                      <span className="font-bold text-forest">${(Number(c.price_matic) * USD_PER_UNIT).toFixed(2)} / CCT</span>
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
                    ${unitUsd} <span className="text-base font-medium text-muted-foreground">USD / CCT</span>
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

                  {!paused && (
                    <div className="mt-5">
                      <span className="mb-2 block text-xs font-semibold uppercase tracking-wider text-muted-foreground">Payment method</span>
                      <div className="grid grid-cols-3 gap-2">
                        <MethodBtn active={method === "card"} onClick={() => setMethod("card")} icon={<CreditCard className="size-4" />} label="Card" />
                        <MethodBtn active={method === "apple"} onClick={() => setMethod("apple")} icon={<Apple className="size-4" />} label="Apple Pay" />
                        <MethodBtn active={method === "google"} onClick={() => setMethod("google")} icon={<GoogleG />} label="Google Pay" />
                      </div>

                      {method === "card" && (
                        <div className="mt-3 space-y-2">
                          <input
                            value={cardNumber}
                            onChange={(e) => setCardNumber(e.target.value)}
                            placeholder="1234 1234 1234 1234"
                            inputMode="numeric"
                            className="w-full rounded-xl border border-border bg-white px-3 py-2.5 text-sm font-medium tracking-wider outline-none focus:border-forest"
                          />
                          <div className="grid grid-cols-2 gap-2">
                            <input value={cardExp} onChange={(e) => setCardExp(e.target.value)} placeholder="MM / YY"
                              className="w-full rounded-xl border border-border bg-white px-3 py-2.5 text-sm font-medium outline-none focus:border-forest" />
                            <input value={cardCvc} onChange={(e) => setCardCvc(e.target.value)} placeholder="CVC" inputMode="numeric"
                              className="w-full rounded-xl border border-border bg-white px-3 py-2.5 text-sm font-medium outline-none focus:border-forest" />
                          </div>
                          <p className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                            <Lock className="size-3" /> Visa · Mastercard · Amex accepted
                          </p>
                        </div>
                      )}
                    </div>
                  )}

                  <div className="mt-4 rounded-xl bg-naturebag p-4 text-sm">
                    <Row label={`${volume.toLocaleString()} CCT × $${unitUsd}`} value={`$${totalUsd}`} />
                    <Row label="Processing fee" value="$0.00" muted />
                    <div className="my-2 h-px bg-border" />
                    <Row label="Total (USD)" value={`$${totalUsd}`} strong />
                  </div>

                  {paused ? (
                    <p className="mt-4 rounded-xl bg-amber-50 p-3 text-sm font-medium text-amber-700">
                      Trading is locked while this project is under disaster review.
                    </p>
                  ) : (
                    <button
                      onClick={handleBuy}
                      disabled={mutation.isPending || credit.status !== "available"}
                      className={`mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold text-white transition disabled:opacity-60 ${method === "apple" ? "bg-black hover:bg-zinc-800" : method === "google" ? "bg-sky hover:bg-sky-600" : "bg-forest hover:bg-forest-deep"}`}
                    >
                      {mutation.isPending
                        ? "Processing…"
                        : !user
                          ? "Sign in to pay"
                          : method === "apple"
                            ? <><Apple className="size-4" /> Pay ${totalUsd} with Apple Pay</>
                            : method === "google"
                              ? <><GoogleG /> Pay ${totalUsd} with Google Pay</>
                              : <><CreditCard className="size-4" /> Pay ${totalUsd}</>}
                    </button>
                  )}
                  <p className="mt-3 flex items-center justify-center gap-1.5 text-center text-[11px] text-muted-foreground">
                    <Lock className="size-3" /> Demo checkout · no real charge
                  </p>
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
                <li>· Card / Apple Pay / Google Pay accepted</li>
                <li>· Live Stripe charging available once a Stripe key is connected</li>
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

function MethodBtn({ active, onClick, icon, label }: { active: boolean; onClick: () => void; icon: React.ReactNode; label: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex flex-col items-center justify-center gap-1 rounded-xl border px-2 py-2.5 text-xs font-semibold transition ${active ? "border-forest bg-emerald-50 text-forest" : "border-border bg-white text-muted-foreground hover:border-forest/40"}`}
    >
      {icon}
      {label}
    </button>
  );
}

function GoogleG() {
  return (
    <svg width="16" height="16" viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3c-1.7 4.7-6.2 8-11.3 8-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.2-.1-2.4-.4-3.5z"/>
      <path fill="#FF3D00" d="M6.3 14.1l6.6 4.8C14.7 15 19 12 24 12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.1z"/>
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29 35 26.6 36 24 36c-5.1 0-9.5-3.3-11.2-7.9l-6.5 5C9.6 39.6 16.2 44 24 44z"/>
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.3-2.3 4.3-4.1 5.6l6.2 5.2C40.7 35.7 44 30.3 44 24c0-1.2-.1-2.4-.4-3.5z"/>
    </svg>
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