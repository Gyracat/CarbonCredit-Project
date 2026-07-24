
-- Remove the service_role policy; service_role bypasses RLS by default in Supabase
DROP POLICY IF EXISTS "Service role can manage all retirements" ON public.retirements;

-- Drop the public version so it's no longer exposed via PostgREST
DROP FUNCTION IF EXISTS public.retire_credit(uuid, numeric, text, text);

-- Create the private version. The server function will call this with the service role
-- after it has already verified the caller is the transaction owner.
CREATE OR REPLACE FUNCTION private.retire_credit(
  p_user_id uuid,
  p_transaction_id uuid,
  p_volume numeric,
  p_reason text,
  p_beneficiary text DEFAULT NULL
)
RETURNS TABLE(
  id uuid,
  certificate_no text,
  volume_cct numeric,
  created_at timestamp with time zone
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO private, public
AS $$
DECLARE
  v_tx RECORD;
  v_project_id uuid;
  v_credit_id uuid;
  v_remaining numeric;
  v_cert_no text;
  v_ret_id uuid;
BEGIN
  IF p_user_id IS NULL THEN
    RAISE EXCEPTION 'User id is required';
  END IF;
  IF p_volume IS NULL OR p_volume <= 0 THEN
    RAISE EXCEPTION 'Invalid volume';
  END IF;
  IF p_reason IS NULL OR length(trim(p_reason)) = 0 THEN
    RAISE EXCEPTION 'Reason is required';
  END IF;

  SELECT t.id, t.buyer_id, t.project_id, t.credit_id, t.volume_cct, t.retired_volume
  INTO v_tx
  FROM public.transactions t
  WHERE t.id = p_transaction_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Transaction not found';
  END IF;
  IF v_tx.buyer_id <> p_user_id THEN
    RAISE EXCEPTION 'Not your transaction';
  END IF;

  v_remaining := v_tx.volume_cct - COALESCE(v_tx.retired_volume, 0);
  IF v_remaining < p_volume THEN
    RAISE EXCEPTION 'Not enough active credits to retire';
  END IF;

  v_project_id := v_tx.project_id;
  v_credit_id := v_tx.credit_id;
  v_cert_no := 'RET-' || upper(encode(gen_random_bytes(4), 'hex'));

  INSERT INTO public.retirements (
    transaction_id, buyer_id, project_id, credit_id, volume_cct, reason, beneficiary_name, certificate_no
  ) VALUES (
    p_transaction_id, p_user_id, v_project_id, v_credit_id, p_volume, p_reason, p_beneficiary, v_cert_no
  )
  RETURNING public.retirements.id INTO v_ret_id;

  UPDATE public.transactions
  SET retired_volume = COALESCE(retired_volume, 0) + p_volume
  WHERE id = p_transaction_id;

  RETURN QUERY
  SELECT r.id, r.certificate_no, r.volume_cct, r.created_at
  FROM public.retirements r
  WHERE r.id = v_ret_id;
END;
$$;

-- Grant execute to service_role only (not authenticated, not anon)
GRANT EXECUTE ON FUNCTION private.retire_credit(uuid, uuid, numeric, text, text) TO service_role;
REVOKE ALL ON FUNCTION private.retire_credit(uuid, uuid, numeric, text, text) FROM authenticated, anon;
