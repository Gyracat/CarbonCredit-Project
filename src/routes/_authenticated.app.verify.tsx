import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import {
  ClipboardCheck,
  MapPin,
  Paperclip,
  ArrowRight,
  ShieldAlert,
  Clock,
  Search,
  Lock,
} from "lucide-react";
import { SiteNav, SiteFooter } from "@/components/landing/site-chrome";
import { getVerificationQueue, getMyRoles } from "@/lib/verification-review.functions";

export const Route = createFileRoute("/_authenticated/app/verify")({
  ssr: false,
  head: () => ({ meta: [{ title: "Verification Queue — CarbonMaps" }] }),
  component: VerifyQueuePage,
});

const ECO_COLOR: Record<string, string> = {
  forest: "#16a34a",
  mangrove: "#0d9488",
  seaweed: "#0ea5e9",
  peatland: "#d97706",
};

function VerifyQueuePage() {
  const queueFetcher = useServerFn(getVerificationQueue);
  const rolesFetcher = useServerFn(getMyRoles);

  const rolesQ = useQuery({ queryKey: ["my-roles"], queryFn: () => rolesFetcher() });
  const isVerifier =
    (rolesQ.data ?? []).includes("consultant") || (rolesQ.data ?? []).includes("admin");

  const { data, isLoading } = useQuery({
    queryKey: ["verify-queue"],
    queryFn: () => queueFetcher(),
    enabled: isVerifier,
  });

  return (
    <div className="min-h-screen bg-naturebag">
      <SiteNav />
      <main className="mx-auto max-w-5xl px-6 py-10">
        <header className="mb-6">
          <h1 className="flex items-center gap-3 text-3xl font-bold text-foreground">
            <ClipboardCheck className="size-7 text-forest" /> Verification Queue
          </h1>
          <p className="mt-1 text-muted-foreground">
            Independently audit submitted projects. You will never see your own projects here.
          </p>
        </header>

        {rolesQ.isLoading ? (
          <div className="h-24 animate-pulse rounded-2xl bg-white" />
        ) : !isVerifier ? (
          <div className="rounded-2xl border border-dashed border-border bg-white p-10 text-center">
            <Lock className="mx-auto size-8 text-muted-foreground" />
            <p className="mt-3 font-semibold text-foreground">Verifier access only</p>
            <p className="mt-1 text-sm text-muted-foreground">
              This queue is for accredited consultants. Ask an admin to grant you the consultant role.
            </p>
          </div>
        ) : isLoading ? (
          <div className="space-y-3">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-24 animate-pulse rounded-2xl bg-white" />
            ))}
          </div>
        ) : (data ?? []).length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border bg-white p-10 text-center">
            <ClipboardCheck className="mx-auto size-8 text-forest" />
            <p className="mt-3 font-semibold text-foreground">Queue is clear</p>
            <p className="mt-1 text-sm text-muted-foreground">No projects are waiting for review right now.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {(data ?? []).map((v: any) => {
              const p = v.project ?? {};
              const color = ECO_COLOR[p.ecosystem] ?? "#16a34a";
              const anomaly = p.disaster_status === "anomaly";
              return (
                <Link
                  key={v.id}
                  to="/app/verify/$id"
                  params={{ id: v.id }}
                  className="block rounded-2xl border border-border bg-white p-5 transition hover:border-forest/40 hover:shadow-md"
                >
                  <div className="flex flex-wrap items-center gap-4">
                    <span
                      className="flex size-11 shrink-0 items-center justify-center rounded-xl text-white"
                      style={{ background: color }}
                    >
                      <MapPin className="size-5" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <h3 className="truncate font-bold text-foreground">{p.name ?? "Project"}</h3>
                        {anomaly && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-red-100 px-2 py-0.5 text-[11px] font-semibold text-red-700">
                            <ShieldAlert className="size-3" /> anomaly
                          </span>
                        )}
                      </div>
                      <p className="truncate text-sm text-muted-foreground">
                        <span className="capitalize">{p.ecosystem}</span> ·{" "}
                        {Number(p.area_ha ?? 0).toLocaleString()} ha ·{" "}
                        {Math.round(p.carbon_ton ?? 0).toLocaleString()} tC ·{" "}
                        {[p.region, p.country].filter(Boolean).join(", ") || "—"}
                      </p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        by {v.submitter?.full_name || v.submitter?.org || "Unknown"} ·{" "}
                        {v.standard === "gold_standard" ? "Gold Standard" : "Verra VCS"}
                      </p>
                    </div>
                    <div className="flex items-center gap-4">
                      <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                        <Paperclip className="size-3.5" /> {v.evidenceCount}
                      </span>
                      <StatusPill status={v.status} />
                      <ArrowRight className="size-5 text-muted-foreground" />
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </main>
      <SiteFooter />
    </div>
  );
}

function StatusPill({ status }: { status: string }) {
  const map: Record<string, { l: string; c: string; i: any }> = {
    submitted: { l: "New", c: "bg-blue-100 text-blue-700", i: Clock },
    under_review: { l: "Reviewing", c: "bg-amber-100 text-amber-700", i: Search },
  };
  const s = map[status] ?? map.submitted;
  const Icon = s.i;
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${s.c}`}>
      <Icon className="size-3.5" /> {s.l}
    </span>
  );
}
