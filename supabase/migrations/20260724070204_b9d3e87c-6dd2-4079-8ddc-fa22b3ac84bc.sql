
-- Drop the private version; we keep business logic in one exposed function
DROP FUNCTION IF EXISTS private.retire_credit(uuid, uuid, numeric, text, text);

-- Create public version (same as original design, with internal auth.uid() check)
CREATE OR REPLACE FUNCTION public.retire_credit(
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
SET search_path TO public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_tx RECORD;
  v_project_id uuid;
  v_credit_id uuid;
  v_remaining numeric;
  v_cert_no text;
  v_ret_id uuid;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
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
  IF v_tx.buyer_id <> v_uid THEN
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
    p_transaction_id, v_uid, v_project_id, v_credit_id, p_volume, p_reason, p_beneficiary, v_cert_no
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

-- Ensure service role can execute it (for admin scripts if needed)
GRANT EXECUTE ON FUNCTION public.retire_credit(uuid, numeric, text, text) TO service_role;
