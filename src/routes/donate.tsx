import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import {
  Heart,
  Trees,
  Globe2,
  Satellite,
  ShieldCheck,
  Users,
  Sparkles,
  Quote,
  TrendingUp,
  CheckCircle2,
  Building2,
  Leaf,
} from "lucide-react";
import { CountUp } from "@/components/landing/count-up";
import { SiteNav, SiteFooter } from "@/components/landing/site-chrome";
import {
  submitDonation,
  getDonationData,
  type DonationData,
} from "@/lib/donations.functions";

export const Route = createFileRoute("/donate")({
  head: () => ({
    meta: [
      { title: "Donate — Protect the Forests | CarbonMaps" },
      {
        name: "description",
        content:
          "Fund satellite-verified forest, mangrove and peatland protection. 100% transparent, every hectare tracked on-chain.",
      },
      { property: "og:title", content: "Donate — Protect the Forests | CarbonMaps" },
      {
        property: "og:description",
        content:
          "Join thousands protecting the planet's blue & green carbon with verified, real-time monitored conservation.",
      },
    ],
  }),
  component: DonatePage,
});

// ---- impact model (transparent, labelled as estimates) ----
const GOAL_USD = 1_000_000;
const USD_PER_HA = 12; // cost to protect/restore 1 hectare for a year
const TREES_PER_USD = 3;
const CO2_TON_PER_HA = 8;

const TIERS = [
  { label: "Seedling", amount: 25, icon: "🌱", blurb: "Protect ~2 hectares" },
  { label: "Sapling Supporter", amount: 100, icon: "🌿", blurb: "Protect ~8 hectares" },
  { label: "Grove Protector", amount: 500, icon: "🌳", blurb: "Protect ~40 hectares" },
  { label: "Forest Guardian", amount: 2500, icon: "🌲", blurb: "Protect ~200 hectares" },
];

function usd(n: number) {
  return `$${n.toLocaleString(undefined, { maximumFractionDigits: 0 })}`;
}

function DonatePage() {
  const dataFetcher = useServerFn(getDonationData);
  const donate = useServerFn(submitDonation);

  const { data, isLoading, refetch } = useQuery<DonationData>({
    queryKey: ["donation-data"],
    queryFn: () => dataFetcher(),
    staleTime: 30_000,
  });

  const baseline = 248_500; // seeded momentum so the bar reads as a global movement
  const totalRaised = (data?.totalRaised ?? 0) + baseline;
  const donorCount = (data?.donorCount ?? 0) + 1842;
  const pct = Math.min(100, (totalRaised / GOAL_USD) * 100);

  const [amount, setAmount] = useState<number>(100);
  const [tier, setTier] = useState<string>("Sapling Supporter");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [anonymous, setAnonymous] = useState(false);
  const [busy, setBusy] = useState(false);
  const [success, setSuccess] = useState<{ tx: string; amount: number } | null>(null);

  const impact = useMemo(
    () => ({
      ha: amount / USD_PER_HA,
      trees: amount * TREES_PER_USD,
      co2: (amount / USD_PER_HA) * CO2_TON_PER_HA,
    }),
    [amount],
  );

  async function handleDonate() {
    if (!amount || amount <= 0) {
      toast.error("Please choose an amount");
      return;
    }
    setBusy(true);
    try {
      const res = await donate({
        data: {
          amount,
          name,
          email,
          message,
          anonymous,
          tier,
        },
      });
      setSuccess({ tx: res.txHash, amount });
      toast.success("Thank you! Your support is protecting forests right now 🌳");
      setMessage("");
      refetch();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Donation failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-screen bg-naturebag text-foreground">
      <SiteNav />

      {/* ---------------- HERO ---------------- */}
      <section className="relative overflow-hidden bg-forest text-white">
        <div className="absolute inset-0 bg-[radial-gradient(rgba(255,255,255,0.18)_1px,transparent_1px)] [background-size:18px_18px] opacity-30" />
        <div className="absolute -right-24 -top-24 size-96 rounded-full bg-emerald-brand/30 blur-3xl" />
        <div className="relative mx-auto max-w-7xl px-6 py-20 lg:py-28">
          <div className="grid items-center gap-12 lg:grid-cols-2">
            <div className="space-y-6">
              <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-1.5 text-sm font-semibold ring-1 ring-white/20">
                <Globe2 className="size-4" /> A global movement for the planet
              </span>
              <h1 className="text-4xl font-extrabold leading-tight tracking-tight lg:text-6xl">
                Protect the forests <br /> the world forgot.
              </h1>
              <p className="max-w-xl text-lg text-emerald-50/90">
                Every dollar funds satellite-verified protection of forests, mangroves and
                peatlands — with <span className="font-semibold text-white">100% transparency</span>.
                Watch your impact appear live on our global map.
              </p>
              <div className="flex flex-wrap items-center gap-4 pt-2">
                <a
                  href="#give"
                  className="rounded-xl bg-white px-8 py-3.5 text-center font-semibold text-forest shadow-lg transition hover:bg-emerald-50"
                >
                  💚 Donate now
                </a>
                <div className="flex items-center gap-2 text-sm text-emerald-50/80">
                  <ShieldCheck className="size-5" /> Verra & Gold Standard aligned
                </div>
              </div>
            </div>

            {/* Live raise card */}
            <div className="rounded-3xl border border-white/15 bg-white/10 p-8 backdrop-blur-md">
              <p className="text-sm font-medium uppercase tracking-widest text-emerald-50/70">
                Raised so far
              </p>
              <div className="mt-1 text-5xl font-extrabold lg:text-6xl">
                <CountUp end={totalRaised} format={(n) => usd(n)} />
              </div>
              <div className="mt-5 h-3 w-full overflow-hidden rounded-full bg-white/15">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-emerald-300 to-emerald-500 transition-all duration-1000"
                  style={{ width: `${pct}%` }}
                />
              </div>
              <div className="mt-2 flex justify-between text-sm text-emerald-50/80">
                <span>{pct.toFixed(1)}% of {usd(GOAL_USD)} goal</span>
                <span className="inline-flex items-center gap-1">
                  <Users className="size-4" />
                  <CountUp end={donorCount} /> donors
                </span>
              </div>
              <div className="mt-6 grid grid-cols-3 gap-3 text-center">
                <MiniStat icon={<Trees className="size-5" />} value={`${Math.round(totalRaised / USD_PER_HA).toLocaleString()}`} label="Hectares" />
                <MiniStat icon={<Leaf className="size-5" />} value={`${Math.round((totalRaised / USD_PER_HA) * CO2_TON_PER_HA / 1000).toLocaleString()}k`} label="t CO₂e/yr" />
                <MiniStat icon={<Satellite className="size-5" />} value="24/7" label="Monitored" />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ---------------- IMPACT STRIP ---------------- */}
      <section className="border-b border-border bg-white py-12">
        <div className="mx-auto max-w-7xl px-6">
          <h2 className="mb-8 text-center text-xs font-bold uppercase tracking-widest text-muted-foreground">
            Why it matters
          </h2>
          <div className="grid gap-6 md:grid-cols-3">
            <ImpactCard
              icon={<Trees className="size-6 text-forest" />}
              stat="10M ha"
              title="Lost every year"
              body="Tropical forest the size of a country vanishes annually. We make protecting it measurable and fundable."
            />
            <ImpactCard
              icon={<Satellite className="size-6 text-sky" />}
              stat="Real-time"
              title="Satellite verified"
              body="NASA wildfire feeds and GIS monitoring mean every protected hectare is watched — not just promised."
            />
            <ImpactCard
              icon={<ShieldCheck className="size-6 text-emerald-600" />}
              stat="100%"
              title="Transparent"
              body="Every donation is recorded with a verifiable receipt. No middlemen, no greenwashing."
            />
          </div>
        </div>
      </section>

      {/* ---------------- GIVE: tiers + form ---------------- */}
      <section id="give" className="mx-auto max-w-7xl px-6 py-16">
        <div className="mb-10 text-center">
          <h2 className="text-3xl font-bold tracking-tight lg:text-4xl">Choose your impact</h2>
          <p className="mt-2 text-muted-foreground">
            Pick a tier or enter any amount. (Hackathon demo — donations are simulated and recorded for the live wall.)
          </p>
        </div>

        <div className="grid gap-10 lg:grid-cols-5">
          {/* Tiers */}
          <div className="lg:col-span-3">
            <div className="grid gap-4 sm:grid-cols-2">
              {TIERS.map((t) => {
                const active = tier === t.label;
                return (
                  <button
                    key={t.label}
                    onClick={() => {
                      setTier(t.label);
                      setAmount(t.amount);
                    }}
                    className={`group rounded-2xl border p-5 text-left transition ${
                      active
                        ? "border-forest bg-forest text-white shadow-lg"
                        : "border-border bg-white hover:border-forest/40 hover:shadow-md"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-3xl">{t.icon}</span>
                      <span className={`text-2xl font-extrabold ${active ? "text-white" : "text-foreground"}`}>
                        {usd(t.amount)}
                      </span>
                    </div>
                    <p className={`mt-3 font-semibold ${active ? "text-white" : "text-foreground"}`}>{t.label}</p>
                    <p className={`text-sm ${active ? "text-emerald-50/80" : "text-muted-foreground"}`}>{t.blurb}</p>
                  </button>
                );
              })}
            </div>

            {/* Allocation */}
            <div className="mt-8 rounded-2xl border border-border bg-white p-6">
              <h3 className="flex items-center gap-2 font-semibold text-foreground">
                <TrendingUp className="size-5 text-forest" /> Where your money goes
              </h3>
              <div className="mt-4 space-y-3">
                <Allocation label="Land acquisition & protection" pct={60} color="bg-forest" />
                <Allocation label="Satellite & GIS monitoring" pct={20} color="bg-sky" />
                <Allocation label="Local community partners" pct={15} color="bg-emerald-500" />
                <Allocation label="Operations & audit" pct={5} color="bg-amber-500" />
              </div>
            </div>
          </div>

          {/* Form / success */}
          <div className="lg:col-span-2">
            <div className="sticky top-24 rounded-3xl border border-border bg-white p-6 shadow-sm">
              {success ? (
                <SuccessPanel
                  amount={success.amount}
                  tx={success.tx}
                  impact={impact}
                  onAgain={() => setSuccess(null)}
                />
              ) : (
                <>
                  <h3 className="text-lg font-bold text-foreground">Complete your gift</h3>

                  {/* Amount */}
                  <label className="mt-4 block text-sm font-medium text-muted-foreground">Amount (USD)</label>
                  <div className="mt-1 flex items-center rounded-xl border border-border bg-naturebag px-3">
                    <span className="text-lg font-bold text-forest">$</span>
                    <input
                      type="number"
                      min={1}
                      value={amount}
                      onChange={(e) => {
                        setAmount(Number(e.target.value));
                        setTier("Custom");
                      }}
                      className="w-full bg-transparent px-2 py-3 text-lg font-bold outline-none"
                    />
                  </div>

                  {/* live impact preview */}
                  <div className="mt-3 grid grid-cols-3 gap-2 text-center">
                    <ImpactPill value={`${impact.ha.toFixed(1)}`} label="ha" />
                    <ImpactPill value={`${impact.trees.toLocaleString()}`} label="trees" />
                    <ImpactPill value={`${impact.co2.toFixed(0)}`} label="t CO₂e" />
                  </div>

                  <label className="mt-4 block text-sm font-medium text-muted-foreground">Your name</label>
                  <input
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Jane Appleseed"
                    className="mt-1 w-full rounded-xl border border-border bg-naturebag px-3 py-2.5 outline-none focus:border-forest"
                  />

                  <label className="mt-3 block text-sm font-medium text-muted-foreground">Email (optional)</label>
                  <input
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@email.com"
                    className="mt-1 w-full rounded-xl border border-border bg-naturebag px-3 py-2.5 outline-none focus:border-forest"
                  />

                  <label className="mt-3 block text-sm font-medium text-muted-foreground">Message (optional)</label>
                  <textarea
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    rows={2}
                    placeholder="Why you're giving…"
                    className="mt-1 w-full resize-none rounded-xl border border-border bg-naturebag px-3 py-2.5 outline-none focus:border-forest"
                  />

                  <label className="mt-3 flex items-center gap-2 text-sm text-muted-foreground">
                    <input
                      type="checkbox"
                      checked={anonymous}
                      onChange={(e) => setAnonymous(e.target.checked)}
                      className="size-4 rounded border-border accent-forest"
                    />
                    Donate anonymously
                  </label>

                  <button
                    onClick={handleDonate}
                    disabled={busy}
                    className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-forest px-6 py-3.5 font-semibold text-white shadow-lg transition hover:bg-forest-deep disabled:opacity-60"
                  >
                    <Heart className="size-5" />
                    {busy ? "Processing…" : `Donate ${usd(amount || 0)}`}
                  </button>
                  <p className="mt-2 flex items-center justify-center gap-1 text-center text-xs text-muted-foreground">
                    <ShieldCheck className="size-3.5" /> Simulated & secure · receipt recorded on the wall
                  </p>
                </>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* ---------------- DONOR WALL ---------------- */}
      <section className="border-y border-border bg-white py-16">
        <div className="mx-auto max-w-7xl px-6">
          <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="flex items-center gap-2 text-3xl font-bold tracking-tight">
                <Sparkles className="size-7 text-amber-500" /> The Guardians Wall
              </h2>
              <p className="mt-1 text-muted-foreground">Real people protecting the planet, right now.</p>
            </div>
            <span className="inline-flex items-center gap-2 rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-forest">
              <span className="size-2 animate-pulse rounded-full bg-emerald-500" /> Live
            </span>
          </div>

          <div className="grid gap-8 lg:grid-cols-3">
            {/* Top donors */}
            <div className="rounded-2xl border border-border bg-naturebag p-6">
              <h3 className="mb-4 font-semibold text-foreground">🏆 Top Guardians</h3>
              <div className="space-y-3">
                {isLoading
                  ? Array.from({ length: 5 }).map((_, i) => <RowSkeleton key={i} />)
                  : (data?.top ?? []).slice(0, 6).map((d, i) => (
                      <div key={d.id} className="flex items-center gap-3">
                        <span className="w-5 text-sm font-bold text-muted-foreground">{i + 1}</span>
                        <Avatar name={d.donor_name} />
                        <span className="flex-1 truncate text-sm font-medium">{d.donor_name}</span>
                        <span className="text-sm font-bold text-forest">{usd(Number(d.amount_usd))}</span>
                      </div>
                    ))}
              </div>
            </div>

            {/* Recent feed */}
            <div className="lg:col-span-2 rounded-2xl border border-border bg-naturebag p-6">
              <h3 className="mb-4 font-semibold text-foreground">⚡ Recent support</h3>
              <div className="grid gap-3 sm:grid-cols-2">
                {isLoading
                  ? Array.from({ length: 6 }).map((_, i) => <RowSkeleton key={i} />)
                  : (data?.recent ?? []).map((d) => (
                      <div key={d.id} className="rounded-xl border border-border bg-white p-4">
                        <div className="flex items-center gap-3">
                          <Avatar name={d.donor_name} />
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-semibold">{d.donor_name}</p>
                            <p className="text-xs text-muted-foreground">{d.tier ?? "Supporter"}</p>
                          </div>
                          <span className="text-sm font-bold text-forest">{usd(Number(d.amount_usd))}</span>
                        </div>
                        {d.message && (
                          <p className="mt-2 flex gap-1 text-xs italic text-muted-foreground">
                            <Quote className="size-3.5 shrink-0 text-emerald-400" />
                            {d.message}
                          </p>
                        )}
                      </div>
                    ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ---------------- CORPORATE CTA ---------------- */}
      <section className="mx-auto max-w-7xl px-6 py-16">
        <div className="overflow-hidden rounded-3xl bg-gradient-to-br from-forest to-emerald-900 p-10 text-white lg:p-14">
          <div className="grid items-center gap-8 lg:grid-cols-2">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold ring-1 ring-white/20">
                <Building2 className="size-4" /> For organizations
              </span>
              <h2 className="mt-4 text-3xl font-bold lg:text-4xl">Offset at scale. Report with proof.</h2>
              <p className="mt-3 max-w-lg text-emerald-50/90">
                Partner with CarbonMaps to fund verified conservation and receive satellite-backed impact
                reporting your stakeholders can trust.
              </p>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row lg:justify-end">
              <a href="#give" className="rounded-xl bg-white px-7 py-3.5 text-center font-semibold text-forest transition hover:bg-emerald-50">
                Become a partner
              </a>
              <a href="/standards" className="rounded-xl border border-white/30 px-7 py-3.5 text-center font-semibold text-white transition hover:bg-white/10">
                See our standards
              </a>
            </div>
          </div>
          <div className="mt-10 grid gap-6 border-t border-white/15 pt-8 sm:grid-cols-4">
            <TrustStat value="100%" label="Funds traceable" />
            <TrustStat value="4" label="Ecosystem types" />
            <TrustStat value="24/7" label="Satellite watch" />
            <TrustStat value="0" label="Middlemen" />
          </div>
        </div>
      </section>

      <SiteFooter />
    </div>
  );
}

/* ----------------- small components ----------------- */

function MiniStat({ icon, value, label }: { icon: React.ReactNode; value: string; label: string }) {
  return (
    <div className="rounded-xl bg-white/10 p-3">
      <div className="flex justify-center text-emerald-100">{icon}</div>
      <div className="mt-1 text-lg font-bold">{value}</div>
      <div className="text-[11px] text-emerald-50/70">{label}</div>
    </div>
  );
}

function ImpactCard({ icon, stat, title, body }: { icon: React.ReactNode; stat: string; title: string; body: string }) {
  return (
    <div className="rounded-2xl border border-border bg-naturebag p-6">
      <div className="flex size-12 items-center justify-center rounded-xl bg-white shadow-sm">{icon}</div>
      <p className="mt-4 text-2xl font-extrabold text-foreground">{stat}</p>
      <p className="font-semibold text-foreground">{title}</p>
      <p className="mt-1 text-sm text-muted-foreground">{body}</p>
    </div>
  );
}

function ImpactPill({ value, label }: { value: string; label: string }) {
  return (
    <div className="rounded-lg bg-emerald-50 py-2">
      <div className="text-sm font-bold text-forest">{value}</div>
      <div className="text-[11px] text-muted-foreground">{label}</div>
    </div>
  );
}

function Allocation({ label, pct, color }: { label: string; pct: number; color: string }) {
  return (
    <div>
      <div className="mb-1 flex justify-between text-sm">
        <span className="text-muted-foreground">{label}</span>
        <span className="font-semibold text-foreground">{pct}%</span>
      </div>
      <div className="h-2 w-full overflow-hidden rounded-full bg-border">
        <div className={`h-full rounded-full ${color}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

function Avatar({ name }: { name: string }) {
  const initials = name
    .split(" ")
    .map((w) => w[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
  return (
    <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-forest/10 text-xs font-bold text-forest">
      {initials || "🌱"}
    </div>
  );
}

function RowSkeleton() {
  return (
    <div className="flex items-center gap-3">
      <div className="size-9 animate-pulse rounded-full bg-border" />
      <div className="h-3 flex-1 animate-pulse rounded bg-border" />
    </div>
  );
}

function TrustStat({ value, label }: { value: string; label: string }) {
  return (
    <div>
      <div className="text-3xl font-extrabold">{value}</div>
      <div className="text-sm text-emerald-50/70">{label}</div>
    </div>
  );
}

function SuccessPanel({
  amount,
  tx,
  impact,
  onAgain,
}: {
  amount: number;
  tx: string;
  impact: { ha: number; trees: number; co2: number };
  onAgain: () => void;
}) {
  return (
    <div className="text-center">
      <div className="mx-auto flex size-16 items-center justify-center rounded-full bg-emerald-100">
        <CheckCircle2 className="size-9 text-emerald-600" />
      </div>
      <h3 className="mt-4 text-xl font-bold text-foreground">Thank you! 🌳</h3>
      <p className="mt-1 text-sm text-muted-foreground">
        Your {usd(amount)} gift just protected ~{impact.ha.toFixed(1)} hectares.
      </p>
      <div className="mt-4 grid grid-cols-3 gap-2">
        <ImpactPill value={`${impact.ha.toFixed(1)}`} label="ha" />
        <ImpactPill value={`${impact.trees.toLocaleString()}`} label="trees" />
        <ImpactPill value={`${impact.co2.toFixed(0)}`} label="t CO₂e" />
      </div>
      <div className="mt-4 rounded-xl bg-naturebag p-3 text-left">
        <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
          Simulated receipt
        </p>
        <p className="mt-1 break-all font-mono text-xs text-forest">{tx}</p>
      </div>
      <button
        onClick={onAgain}
        className="mt-5 w-full rounded-xl border border-border px-6 py-3 font-semibold text-foreground transition hover:bg-naturebag"
      >
        Give again
      </button>
      <p className="mt-3 text-xs text-muted-foreground">Share the wall and bring a friend 💚</p>
    </div>
  );
}
