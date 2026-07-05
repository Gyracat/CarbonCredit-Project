import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import {
  ShieldCheck,
  Upload,
  Clock,
  Search,
  CheckCircle2,
  XCircle,
  RefreshCw,
  FileCheck2,
  Leaf,
} from "lucide-react";
import { SiteNav, SiteFooter } from "@/components/landing/site-chrome";
import {
  getMyProjectsWithVerification,
  submitForVerification,
  resubmitVerification,
} from "@/lib/verification.functions";

export const Route = createFileRoute("/_authenticated/app/verifications")({
  ssr: false,
  head: () => ({ meta: [{ title: "My Verifications — CarbonMaps" }] }),
  component: MyVerificationsPage,
});

const STEPS = ["submitted", "under_review", "decided"] as const;

function stageIndex(status?: string) {
  if (!status) return -1;
  if (status === "submitted") return 0;
  if (status === "under_review") return 1;
  if (status === "changes_requested") return 1;
  return 2; // approved / rejected
}

function MyVerificationsPage() {
  const listFetcher = useServerFn(getMyProjectsWithVerification);
  const submit = useServerFn(submitForVerification);
  const resubmit = useServerFn(resubmitVerification);

  const { data, isLoading, refetch } = useQuery({
    queryKey: ["my-verifications"],
    queryFn: () => listFetcher(),
  });

  return (
    <div className="min-h-screen bg-naturebag">
      <SiteNav />
      <main className="mx-auto max-w-4xl px-6 py-10">
        <header className="mb-6">
          <h1 className="flex items-center gap-3 text-3xl font-bold text-foreground">
            <ShieldCheck className="size-7 text-forest" /> My Verifications
          </h1>
          <p className="mt-1 text-muted-foreground">
            Submit measured projects for independent audit, and track each one to certification.
          </p>
        </header>

        {isLoading ? (
          <div className="space-y-3">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-28 animate-pulse rounded-2xl bg-white" />
            ))}
          </div>
        ) : (data ?? []).length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border bg-white p-10 text-center">
            <Leaf className="mx-auto size-8 text-forest" />
            <p className="mt-3 font-semibold text-foreground">No projects yet</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Measure a piece of land first, then submit it here for verification.
            </p>
            <Link
              to="/app/measure"
              className="mt-4 inline-block rounded-xl bg-forest px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-forest-deep"
            >
              Measure land
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {(data ?? []).map((p: any) => (
              <ProjectRow
                key={p.id}
                project={p}
                onSubmit={submit}
                onResubmit={resubmit}
                onDone={refetch}
              />
            ))}
          </div>
        )}
      </main>
      <SiteFooter />
    </div>
  );
}

function ProjectRow({
  project,
  onSubmit,
  onResubmit,
  onDone,
}: {
  project: any;
  onSubmit: any;
  onResubmit: any;
  onDone: () => void;
}) {
  const v = project.verification;
  const [open, setOpen] = useState(false);
  const [standard, setStandard] = useState("verra_vcs");
  const [note, setNote] = useState("");
  const [files, setFiles] = useState<FileList | null>(null);
  const [busy, setBusy] = useState(false);

  const canSubmit = project.status === "draft" && (!v || v.status === "rejected");
  const canResubmit = v && v.status === "changes_requested";

  async function uploadEvidence(): Promise<string[]> {
    if (!files || files.length === 0) return [];
    const urls: string[] = [];
    for (const file of Array.from(files).slice(0, 8)) {
      const path = `${project.owner_id ?? "u"}/${project.id}/${Date.now()}-${file.name}`;
      const { error } = await supabase.storage
        .from("verification-evidence")
        .upload(path, file, { upsert: true });
      if (!error) {
        const { data } = supabase.storage.from("verification-evidence").getPublicUrl(path);
        if (data?.publicUrl) urls.push(data.publicUrl);
      }
    }
    return urls;
  }

  async function handleSubmit() {
    setBusy(true);
    try {
      let evidenceUrls: string[] = [];
      try {
        evidenceUrls = await uploadEvidence();
      } catch {
        toast.message("Evidence upload skipped", { description: "Submitting without files." });
      }
      if (canResubmit) {
        await onResubmit({ data: { verificationId: v.id, evidenceUrls, note } });
        toast.success("Resubmitted for review");
      } else {
        await onSubmit({ data: { projectId: project.id, standard, evidenceUrls, note } });
        toast.success("Submitted for independent verification 🎉");
      }
      setOpen(false);
      onDone();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Submission failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="rounded-2xl border border-border bg-white p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="font-bold text-foreground">{project.name}</h3>
          <p className="text-sm text-muted-foreground">
            <span className="capitalize">{project.ecosystem}</span> ·{" "}
            {Number(project.area_ha).toLocaleString()} ha ·{" "}
            {Math.round(project.carbon_ton).toLocaleString()} tC
          </p>
        </div>
        <StatusBadge status={v?.status} projectStatus={project.status} />
      </div>

      {v && <Timeline status={v.status} />}

      {v?.status === "changes_requested" && v.change_request && (
        <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
          <span className="font-semibold">Changes requested: </span>
          {v.change_request}
        </div>
      )}

      {v?.status === "approved" && (
        <Link
          to="/certificate/$certNo"
          params={{ certNo: v.certificate_no }}
          className="mt-3 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800 transition hover:bg-emerald-100"
        >
          <FileCheck2 className="size-4" />
          Certified · <span className="font-mono font-semibold">{v.certificate_no}</span>
          <span className="ml-auto text-xs font-medium">View certificate →</span>
        </Link>
      )}

      {(canSubmit || canResubmit) && !open && (
        <button
          onClick={() => setOpen(true)}
          className="mt-4 inline-flex items-center gap-2 rounded-xl bg-forest px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-forest-deep"
        >
          {canResubmit ? <RefreshCw className="size-4" /> : <ShieldCheck className="size-4" />}
          {canResubmit ? "Resubmit with changes" : "Submit for verification"}
        </button>
      )}

      {open && (
        <div className="mt-4 space-y-3 rounded-xl border border-border bg-naturebag p-4">
          {!canResubmit && (
            <div>
              <label className="text-sm font-medium text-muted-foreground">Standard</label>
              <div className="mt-1 flex gap-2">
                {[
                  { v: "verra_vcs", l: "Verra VCS" },
                  { v: "gold_standard", l: "Gold Standard" },
                ].map((s) => (
                  <button
                    key={s.v}
                    onClick={() => setStandard(s.v)}
                    className={`rounded-lg border px-3 py-1.5 text-sm transition ${
                      standard === s.v
                        ? "border-forest bg-forest text-white"
                        : "border-border bg-white hover:border-forest/40"
                    }`}
                  >
                    {s.l}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div>
            <label className="flex items-center gap-1.5 text-sm font-medium text-muted-foreground">
              <Upload className="size-4" /> Evidence (photos / documents)
            </label>
            <input
              type="file"
              multiple
              accept="image/*,application/pdf"
              onChange={(e) => setFiles(e.target.files)}
              className="mt-1 w-full text-sm text-muted-foreground file:mr-3 file:rounded-lg file:border-0 file:bg-forest file:px-3 file:py-1.5 file:text-white"
            />
          </div>

          <div>
            <label className="text-sm font-medium text-muted-foreground">Note to verifier</label>
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              rows={2}
              placeholder="Anything the auditor should know…"
              className="mt-1 w-full resize-none rounded-lg border border-border bg-white px-3 py-2 text-sm outline-none focus:border-forest"
            />
          </div>

          <div className="flex gap-2">
            <button
              onClick={handleSubmit}
              disabled={busy}
              className="rounded-xl bg-forest px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-forest-deep disabled:opacity-60"
            >
              {busy ? "Submitting…" : "Confirm submission"}
            </button>
            <button
              onClick={() => setOpen(false)}
              className="rounded-xl border border-border px-4 py-2.5 text-sm font-medium transition hover:bg-white"
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function StatusBadge({ status, projectStatus }: { status?: string; projectStatus: string }) {
  const map: Record<string, { label: string; cls: string; icon: any }> = {
    submitted: { label: "Submitted", cls: "bg-blue-100 text-blue-700", icon: Clock },
    under_review: { label: "Under review", cls: "bg-amber-100 text-amber-700", icon: Search },
    changes_requested: { label: "Changes requested", cls: "bg-purple-100 text-purple-700", icon: RefreshCw },
    approved: { label: "Verified", cls: "bg-emerald-100 text-emerald-700", icon: CheckCircle2 },
    rejected: { label: "Rejected", cls: "bg-red-100 text-red-700", icon: XCircle },
  };
  const s =
    status && map[status]
      ? map[status]
      : projectStatus === "draft"
        ? { label: "Draft", cls: "bg-gray-100 text-gray-600", icon: Clock }
        : { label: projectStatus, cls: "bg-gray-100 text-gray-600", icon: Clock };
  const Icon = s.icon;
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${s.cls}`}>
      <Icon className="size-3.5" /> {s.label}
    </span>
  );
}

function Timeline({ status }: { status: string }) {
  const idx = stageIndex(status);
  const rejected = status === "rejected";
  const labels = ["Submitted", status === "changes_requested" ? "Changes" : "Under review", rejected ? "Rejected" : "Certified"];
  return (
    <div className="mt-4 flex items-center gap-2">
      {labels.map((lab, i) => {
        const done = i <= idx;
        const isLast = i === labels.length - 1;
        const color = rejected && isLast ? "bg-red-500" : done ? "bg-forest" : "bg-gray-200";
        return (
          <div key={i} className="flex flex-1 items-center gap-2">
            <div className="flex items-center gap-1.5">
              <span className={`size-2.5 rounded-full ${color}`} />
              <span className={`text-xs ${done ? "font-medium text-foreground" : "text-muted-foreground"}`}>
                {lab}
              </span>
            </div>
            {!isLast && <div className={`h-px flex-1 ${i < idx ? "bg-forest" : "bg-gray-200"}`} />}
          </div>
        );
      })}
    </div>
  );
}
