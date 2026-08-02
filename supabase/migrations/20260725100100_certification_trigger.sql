-- ============================================================
-- CarbonMaps · Standard Certification
-- On verification approval, auto-issue a tradable credit listing.
-- Depends on public.verifications (previous migration).
-- ============================================================

CREATE OR REPLACE FUNCTION public.issue_credits_on_approval()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_co2e NUMERIC;
  vol    NUMERIC;
BEGIN
  IF NEW.status = 'approved' AND (OLD.status IS DISTINCT FROM 'approved') THEN
    SELECT co2e_ton INTO v_co2e FROM public.projects WHERE id = NEW.project_id;
    vol := GREATEST(ROUND(COALESCE(v_co2e, 0)), 0);  -- 1 CCT = 1 t CO2e

    IF vol > 0 AND NOT EXISTS (
      SELECT 1 FROM public.carbon_credits WHERE project_id = NEW.project_id
    ) THEN
      INSERT INTO public.carbon_credits (
        project_id, volume_cct, remaining_cct, price_matic,
        status, certificate_no, standard, listed, nft_token_id
      ) VALUES (
        NEW.project_id, vol, vol, 0.03,
        'available', NEW.certificate_no, NEW.standard, true,
        'NFT-' || upper(substr(NEW.id::text, 1, 8))
      );
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_issue_credits_on_approval ON public.verifications;
CREATE TRIGGER trg_issue_credits_on_approval
  AFTER UPDATE ON public.verifications
  FOR EACH ROW
  EXECUTE FUNCTION public.issue_credits_on_approval();
