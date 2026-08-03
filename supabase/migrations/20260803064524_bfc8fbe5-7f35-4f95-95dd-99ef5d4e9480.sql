-- 1. Lock down SECURITY DEFINER functions from direct API execution
REVOKE ALL ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.buy_credit(uuid, numeric, text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.retire_credit(uuid, numeric, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.buy_credit(uuid, numeric, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.retire_credit(uuid, numeric, text, text) TO authenticated;

-- 2. Donations: replace always-true insert policy with validated one
DROP POLICY IF EXISTS "Anyone can donate" ON public.donations;

CREATE OR REPLACE FUNCTION public.validate_donation()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF NEW.amount_usd IS NULL OR NEW.amount_usd <= 0 OR NEW.amount_usd > 1000000 THEN
    RAISE EXCEPTION 'Invalid donation amount';
  END IF;
  IF length(trim(NEW.donor_name)) = 0 OR length(NEW.donor_name) > 120 THEN
    RAISE EXCEPTION 'Invalid donor name';
  END IF;
  IF NEW.message IS NOT NULL AND length(NEW.message) > 1000 THEN
    RAISE EXCEPTION 'Message too long';
  END IF;
  IF NEW.email IS NOT NULL AND NEW.email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' THEN
    RAISE EXCEPTION 'Invalid email';
  END IF;
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.validate_donation() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS validate_donation_trigger ON public.donations;
CREATE TRIGGER validate_donation_trigger
BEFORE INSERT OR UPDATE ON public.donations
FOR EACH ROW EXECUTE FUNCTION public.validate_donation();

CREATE POLICY "Anyone can submit a donation"
ON public.donations FOR INSERT TO anon, authenticated
WITH CHECK (
  amount_usd > 0
  AND amount_usd <= 1000000
  AND length(trim(donor_name)) BETWEEN 1 AND 120
  AND (message IS NULL OR length(message) <= 1000)
);

-- 3. Donations: admin-only read access
CREATE POLICY "Admins can view donations"
ON public.donations FOR SELECT TO authenticated
USING (private.has_role(auth.uid(), 'admin'::app_role));

-- 4. Retirements: admin oversight + scope policies to authenticated
DROP POLICY IF EXISTS "Users can view their own retirements" ON public.retirements;
DROP POLICY IF EXISTS "Users can insert their own retirements" ON public.retirements;

CREATE POLICY "Users and admins can view retirements"
ON public.retirements FOR SELECT TO authenticated
USING (auth.uid() = buyer_id OR private.has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Users can insert their own retirements"
ON public.retirements FOR INSERT TO authenticated
WITH CHECK (auth.uid() = buyer_id);