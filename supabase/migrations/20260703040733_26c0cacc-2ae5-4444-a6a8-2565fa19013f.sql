
-- 1. Donations table with strict RLS
CREATE TABLE IF NOT EXISTS public.donations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  donor_name TEXT NOT NULL,
  email TEXT,
  amount_usd NUMERIC NOT NULL CHECK (amount_usd > 0),
  message TEXT,
  anonymous BOOLEAN NOT NULL DEFAULT false,
  tier TEXT,
  tx_hash TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

GRANT INSERT ON public.donations TO anon, authenticated;
GRANT ALL ON public.donations TO service_role;

ALTER TABLE public.donations ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anyone can donate" ON public.donations;
CREATE POLICY "Anyone can donate" ON public.donations
  FOR INSERT TO anon, authenticated WITH CHECK (true);

-- No SELECT policy on base table => nobody can read raw donations (incl. emails) via API.

-- Public view exposing only non-sensitive fields for the donation wall
CREATE OR REPLACE VIEW public.donations_public
WITH (security_invoker = true) AS
  SELECT id, donor_name, amount_usd, message, anonymous, tier, created_at
  FROM public.donations;

GRANT SELECT ON public.donations_public TO anon, authenticated;

-- 2. Tighten profiles SELECT policy
DROP POLICY IF EXISTS "Profiles viewable by everyone authenticated" ON public.profiles;

-- 3. Move has_role to a private schema so PostgREST no longer exposes it,
--    but RLS policies can still call it.
CREATE SCHEMA IF NOT EXISTS private;
GRANT USAGE ON SCHEMA private TO authenticated, anon, service_role;

CREATE OR REPLACE FUNCTION private.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = _user_id AND role = _role
  )
$$;

REVOKE ALL ON FUNCTION private.has_role(uuid, public.app_role) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION private.has_role(uuid, public.app_role) TO authenticated, service_role;

-- Rewrite policies that used public.has_role to use private.has_role
DROP POLICY IF EXISTS "Owners can update own projects" ON public.projects;
CREATE POLICY "Owners can update own projects" ON public.projects
  FOR UPDATE TO authenticated
  USING (auth.uid() = owner_id
    OR private.has_role(auth.uid(), 'consultant'::public.app_role)
    OR private.has_role(auth.uid(), 'admin'::public.app_role));

DROP POLICY IF EXISTS "Admins can delete" ON public.projects;
CREATE POLICY "Admins can delete" ON public.projects
  FOR DELETE TO authenticated
  USING (private.has_role(auth.uid(), 'admin'::public.app_role));

DROP POLICY IF EXISTS "Project owners and consultants can manage credits" ON public.carbon_credits;
CREATE POLICY "Project owners and consultants can manage credits" ON public.carbon_credits
  FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.projects p WHERE p.id = carbon_credits.project_id AND p.owner_id = auth.uid())
    OR private.has_role(auth.uid(), 'consultant'::public.app_role)
    OR private.has_role(auth.uid(), 'admin'::public.app_role))
  WITH CHECK (EXISTS (SELECT 1 FROM public.projects p WHERE p.id = carbon_credits.project_id AND p.owner_id = auth.uid())
    OR private.has_role(auth.uid(), 'consultant'::public.app_role)
    OR private.has_role(auth.uid(), 'admin'::public.app_role));

DROP POLICY IF EXISTS "Users see own purchases" ON public.transactions;
CREATE POLICY "Users see own purchases" ON public.transactions
  FOR SELECT TO authenticated
  USING (auth.uid() = buyer_id
    OR auth.uid() = seller_id
    OR private.has_role(auth.uid(), 'admin'::public.app_role));

DROP POLICY IF EXISTS "Consultants/admins manage alerts" ON public.disaster_alerts;
CREATE POLICY "Consultants/admins manage alerts" ON public.disaster_alerts
  FOR ALL TO authenticated
  USING (private.has_role(auth.uid(), 'consultant'::public.app_role)
    OR private.has_role(auth.uid(), 'admin'::public.app_role))
  WITH CHECK (private.has_role(auth.uid(), 'consultant'::public.app_role)
    OR private.has_role(auth.uid(), 'admin'::public.app_role));

-- Add admin read policy on profiles using private.has_role
CREATE POLICY "Admins read all profiles" ON public.profiles
  FOR SELECT TO authenticated
  USING (private.has_role(auth.uid(), 'admin'::public.app_role));

-- Users may read their own profile (ensure it exists)
DROP POLICY IF EXISTS "Users read own profile" ON public.profiles;
CREATE POLICY "Users read own profile" ON public.profiles
  FOR SELECT TO authenticated
  USING (auth.uid() = id);

-- Drop public.has_role now that no policies reference it
DROP FUNCTION IF EXISTS public.has_role(uuid, public.app_role);

-- 4. Atomic buy_credit RPC to prevent overselling
CREATE OR REPLACE FUNCTION public.buy_credit(
  p_credit_id uuid,
  p_volume numeric,
  p_wallet text
) RETURNS TABLE (
  id uuid,
  tx_hash text,
  total_matic numeric,
  volume_cct numeric,
  created_at timestamptz
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_credit RECORD;
  v_owner uuid;
  v_project_status text;
  v_unit numeric;
  v_total numeric;
  v_hash text;
  v_new_remaining numeric;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;
  IF p_volume IS NULL OR p_volume <= 0 THEN
    RAISE EXCEPTION 'Invalid volume';
  END IF;

  SELECT c.id, c.project_id, c.price_matic, c.remaining_cct, c.status, c.listed,
         p.owner_id, p.status AS project_status
  INTO v_credit
  FROM public.carbon_credits c
  JOIN public.projects p ON p.id = c.project_id
  WHERE c.id = p_credit_id
  FOR UPDATE OF c;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Listing not found';
  END IF;
  IF NOT v_credit.listed OR v_credit.status <> 'available' THEN
    RAISE EXCEPTION 'Listing not available';
  END IF;
  IF v_credit.project_status = 'paused' THEN
    RAISE EXCEPTION 'Project paused';
  END IF;
  IF v_credit.remaining_cct < p_volume THEN
    RAISE EXCEPTION 'Insufficient credits';
  END IF;

  v_unit := v_credit.price_matic;
  v_total := round((v_unit * p_volume)::numeric, 4);
  v_hash := '0x' || encode(gen_random_bytes(32), 'hex');
  v_new_remaining := v_credit.remaining_cct - p_volume;

  UPDATE public.carbon_credits
  SET remaining_cct = v_new_remaining,
      status = CASE WHEN v_new_remaining <= 0 THEN 'sold' ELSE 'available' END
  WHERE public.carbon_credits.id = v_credit.id;

  RETURN QUERY
  INSERT INTO public.transactions (
    credit_id, project_id, buyer_id, seller_id,
    volume_cct, unit_price_matic, total_matic, tx_hash, buyer_wallet
  ) VALUES (
    v_credit.id, v_credit.project_id, v_uid, v_credit.owner_id,
    p_volume, v_unit, v_total, v_hash, p_wallet
  )
  RETURNING public.transactions.id, public.transactions.tx_hash,
            public.transactions.total_matic, public.transactions.volume_cct,
            public.transactions.created_at;
END;
$$;

REVOKE ALL ON FUNCTION public.buy_credit(uuid, numeric, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.buy_credit(uuid, numeric, text) TO authenticated;
