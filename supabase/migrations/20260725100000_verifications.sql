-- ============================================================
-- CarbonMaps · Independent Verification — table + independence RLS
-- Matches the columns the existing verification.functions.ts uses
-- (submitted_by, note, evidence_urls, change_request, …).
-- ============================================================

CREATE TABLE IF NOT EXISTS public.verifications (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id     UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  submitted_by   UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  verifier_id    UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  standard       TEXT NOT NULL DEFAULT 'verra_vcs'
                   CHECK (standard IN ('verra_vcs','gold_standard')),
  status         TEXT NOT NULL DEFAULT 'submitted'
                   CHECK (status IN ('submitted','under_review','changes_requested','approved','rejected')),
  checklist      JSONB NOT NULL DEFAULT '[]'::jsonb,
  audit_notes    TEXT,
  change_request TEXT,
  note           TEXT,
  evidence_urls  JSONB NOT NULL DEFAULT '[]'::jsonb,
  certificate_no TEXT,
  submitted_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  decided_at     TIMESTAMPTZ,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS verifications_status_idx ON public.verifications (status);
CREATE INDEX IF NOT EXISTS verifications_submitter_idx ON public.verifications (submitted_by);
CREATE INDEX IF NOT EXISTS verifications_project_idx ON public.verifications (project_id);

GRANT SELECT, INSERT, UPDATE ON public.verifications TO authenticated;
GRANT ALL ON public.verifications TO service_role;

ALTER TABLE public.verifications ENABLE ROW LEVEL SECURITY;

-- Owner submits for a project they actually own.
DROP POLICY IF EXISTS "Owner can submit verification" ON public.verifications;
CREATE POLICY "Owner can submit verification"
  ON public.verifications FOR INSERT TO authenticated
  WITH CHECK (
    auth.uid() = submitted_by
    AND EXISTS (SELECT 1 FROM public.projects p WHERE p.id = project_id AND p.owner_id = auth.uid())
  );

-- Owner reads their own.
DROP POLICY IF EXISTS "Owner reads own verifications" ON public.verifications;
CREATE POLICY "Owner reads own verifications"
  ON public.verifications FOR SELECT TO authenticated
  USING (auth.uid() = submitted_by);

-- INDEPENDENCE: verifiers see the queue but never their own projects.
DROP POLICY IF EXISTS "Independent verifiers read queue" ON public.verifications;
CREATE POLICY "Independent verifiers read queue"
  ON public.verifications FOR SELECT TO authenticated
  USING (
    (public.has_role(auth.uid(),'consultant') OR public.has_role(auth.uid(),'admin'))
    AND submitted_by <> auth.uid()
  );

-- Owner can update (resubmit) their own.
DROP POLICY IF EXISTS "Owner can update own verification" ON public.verifications;
CREATE POLICY "Owner can update own verification"
  ON public.verifications FOR UPDATE TO authenticated
  USING (auth.uid() = submitted_by)
  WITH CHECK (auth.uid() = submitted_by);

-- INDEPENDENCE: verifiers decide, never on their own project.
DROP POLICY IF EXISTS "Independent verifiers decide" ON public.verifications;
CREATE POLICY "Independent verifiers decide"
  ON public.verifications FOR UPDATE TO authenticated
  USING (
    (public.has_role(auth.uid(),'consultant') OR public.has_role(auth.uid(),'admin'))
    AND submitted_by <> auth.uid()
  )
  WITH CHECK (submitted_by <> auth.uid());

-- ============================================================
-- Evidence storage bucket (matches verifications.tsx upload path)
-- ============================================================
INSERT INTO storage.buckets (id, name, public)
VALUES ('verification-evidence', 'verification-evidence', true)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "Authenticated can upload evidence" ON storage.objects;
CREATE POLICY "Authenticated can upload evidence"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'verification-evidence');

DROP POLICY IF EXISTS "Evidence is publicly readable" ON storage.objects;
CREATE POLICY "Evidence is publicly readable"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'verification-evidence');
