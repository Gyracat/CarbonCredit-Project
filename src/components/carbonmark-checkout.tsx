import { useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import {
  createCarbonmarkQuote,
  getCarbonmarkOrderStatus,
  placeCarbonmarkOrder,
} from "@/lib/carbonmark.functions";
import { X, Loader2, ShieldCheck, ExternalLink, AlertTriangle, Leaf } from "lucide-react";

export type CarbonmarkTarget = {
  key: string;
  name: string;
  country?: string | null;
  category?: string | null;
};

type Quote = {
  uuid: string;
  tonnes: number;
  costUsd: number;
  pricePerTonne: number;
  vintage: number | null;
};
type Order = Awaited<ReturnType<typeof getCarbonmarkOrderStatus>>;

export function CarbonmarkCheckout({
  target,
  onClose,
}: {
  target: CarbonmarkTarget;
  onClose: () => void;
}) {
  const quoteFn = useServerFn(createCarbonmarkQuote);
  const orderFn = useServerFn(placeCarbonmarkOrder);
  const statusFn = useServerFn(getCarbonmarkOrderStatus);

  const [step, setStep] = useState<"form" | "quote" | "processing" | "done">("form");
  const [tonnes, setTonnes] = useState("0.1");
  const [beneficiary, setBeneficiary] = useState("");
  const [message, setMessage] = useState("");
  const [quote, setQuote] = useState<Quote | null>(null);
  const [order, setOrder] = useState<Order>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => () => { if (pollRef.current) clearInterval(pollRef.current); }, []);

  async function getQuote() {
    setError(null);
    const n = Number(tonnes);
    if (!Number.isFinite(n) || n <= 0) return setError("Enter a valid amount in tonnes.");
    setBusy(true);
    try {
      const q = await quoteFn({ data: { projectKey: target.key, tonnes: n } });
      setQuote(q);
      setStep("quote");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not get a quote right now.");
    } finally {
      setBusy(false);
    }
  }

  async function confirm() {
    if (!quote) return;
    setError(null);
    setBusy(true);
    setStep("processing");
    try {
      const o = await orderFn({
        data: {
          quoteUuid: quote.uuid,
          beneficiaryName: beneficiary,
          retirementMessage: message,
        },
      });
      setOrder(o);
      if (o && o.status === "COMPLETED") {
        setStep("done");
      } else {
        let tries = 0;
        pollRef.current = setInterval(async () => {
          tries++;
          const s = await statusFn({ data: { quoteUuid: quote.uuid } });
          if (s) setOrder(s);
          if ((s && s.status === "COMPLETED") || tries > 20) {
            if (pollRef.current) clearInterval(pollRef.current);
            setStep("done");
          }
        }, 3000);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "The retirement order could not be completed.");
      setStep("quote");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="fixed inset-0 z-[1000] flex items-end justify-center bg-black/50 p-0 sm:items-center sm:p-6" role="dialog" aria-modal="true">
      <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-2xl border border-border bg-white shadow-xl sm:rounded-2xl">
        <div className="flex items-start justify-between gap-3 border-b border-border p-5">
          <div>
            <span className="mb-1 inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-800">
              <AlertTriangle className="size-3" /> Sandbox — no real charge
            </span>
            <h2 className="text-lg font-bold text-foreground">Buy &amp; retire carbon credits</h2>
            <p className="text-sm text-muted-foreground">
              {target.name} · <span className="font-mono">{target.key}</span>
            </p>
          </div>
          <button onClick={onClose} aria-label="Close" className="rounded-lg p-1.5 text-muted-foreground hover:bg-naturebag">
            <X className="size-5" />
          </button>
        </div>

        <div className="space-y-4 p-5">
          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</div>
          )}

          {step === "form" && (
            <>
              <Field label="Tonnes of CO₂e to retire">
                <input
                  type="number" min="0.001" step="0.001" value={tonnes}
                  onChange={(e) => setTonnes(e.target.value)}
                  className="w-full rounded-xl border border-border px-3 py-2.5 text-sm outline-none focus:border-forest"
                />
              </Field>
              <Field label="Beneficiary name (optional)">
                <input
                  value={beneficiary} onChange={(e) => setBeneficiary(e.target.value)}
                  placeholder="Your name or organisation"
                  className="w-full rounded-xl border border-border px-3 py-2.5 text-sm outline-none focus:border-forest"
                />
              </Field>
              <Field label="Retirement message (optional)">
                <input
                  value={message} onChange={(e) => setMessage(e.target.value)}
                  placeholder="Offsetting our 2026 footprint"
                  className="w-full rounded-xl border border-border px-3 py-2.5 text-sm outline-none focus:border-forest"
                />
              </Field>
              <button onClick={getQuote} disabled={busy}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-forest px-5 py-3 text-sm font-semibold text-white hover:bg-forest-deep disabled:opacity-60">
                {busy ? <Loader2 className="size-4 animate-spin" /> : <Leaf className="size-4" />} Get live quote
              </button>
            </>
          )}

          {step === "quote" && quote && (
            <>
              <div className="rounded-2xl border border-border bg-naturebag p-4 text-sm">
                <Row label="Volume" value={`${quote.tonnes} tCO₂e`} />
                <Row label="Price / tonne" value={`$${quote.pricePerTonne.toFixed(4)}`} />
                {quote.vintage && <Row label="Vintage" value={String(quote.vintage)} />}
                <div className="mt-2 flex items-center justify-between border-t border-border pt-2">
                  <span className="font-semibold text-foreground">Total</span>
                  <span className="text-xl font-extrabold text-forest">${quote.costUsd.toFixed(4)}</span>
                </div>
              </div>
              <div className="flex gap-2">
                <button onClick={() => setStep("form")} className="flex-1 rounded-xl border border-border px-4 py-3 text-sm font-semibold text-muted-foreground hover:bg-naturebag">
                  Back
                </button>
                <button onClick={confirm} disabled={busy}
                  className="flex-[2] inline-flex items-center justify-center gap-2 rounded-xl bg-forest px-5 py-3 text-sm font-semibold text-white hover:bg-forest-deep disabled:opacity-60">
                  <ShieldCheck className="size-4" /> Confirm retirement
                </button>
              </div>
            </>
          )}

          {step === "processing" && (
            <div className="flex flex-col items-center gap-3 py-10 text-center">
              <Loader2 className="size-8 animate-spin text-forest" />
              <p className="font-semibold text-foreground">Retiring credits on-chain…</p>
              <p className="text-sm text-muted-foreground">This usually takes a few seconds.</p>
            </div>
          )}

          {step === "done" && (
            <div className="space-y-4">
              {order?.status === "COMPLETED" ? (
                <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5 text-center">
                  <ShieldCheck className="mx-auto mb-2 size-8 text-forest" />
                  <p className="text-lg font-bold text-forest">Retirement complete</p>
                  <p className="text-sm text-emerald-800">
                    {order.tonnes} tCO₂e retired for ${Number(order.costUsd).toFixed(4)}
                  </p>
                </div>
              ) : (
                <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5 text-center text-sm text-amber-800">
                  Your order is still processing ({order?.status ?? "PENDING"}). It will settle shortly.
                </div>
              )}
              <div className="rounded-2xl border border-border p-4 text-sm">
                <Row label="Project" value={target.name} />
                {order?.beneficiaryName && <Row label="Beneficiary" value={order.beneficiaryName} />}
                {order?.retirementMessage && <Row label="Message" value={order.retirementMessage} />}
                {order?.retirementIndex != null && <Row label="Retirement #" value={String(order.retirementIndex)} />}
                {order?.completedAt && <Row label="Completed" value={new Date(order.completedAt).toLocaleString()} />}
              </div>
              {order?.explorerUrl && (
                <a href={order.explorerUrl} target="_blank" rel="noreferrer"
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-border px-4 py-3 text-sm font-semibold text-sky-700 hover:bg-naturebag">
                  View on blockchain explorer <ExternalLink className="size-4" />
                </a>
              )}
              <button onClick={onClose} className="w-full rounded-xl bg-forest px-5 py-3 text-sm font-semibold text-white hover:bg-forest-deep">
                Done
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-semibold uppercase tracking-wider text-muted-foreground">{label}</span>
      {children}
    </label>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between py-0.5">
      <span className="text-muted-foreground">{label}</span>
      <span className="font-medium text-foreground">{value}</span>
    </div>
  );
}
