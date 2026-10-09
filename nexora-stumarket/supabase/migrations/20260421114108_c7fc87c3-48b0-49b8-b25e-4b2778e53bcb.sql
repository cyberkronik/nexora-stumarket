-- Unique index ensures a single payment reference can only ever map to one order
CREATE UNIQUE INDEX IF NOT EXISTS orders_payment_reference_unique
  ON public.orders (payment_reference)
  WHERE payment_reference IS NOT NULL;

CREATE OR REPLACE FUNCTION public.mark_order_paid(_order_id uuid, _reference text)
 RETURNS orders
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  _order public.orders%ROWTYPE;
  _existing public.orders%ROWTYPE;
BEGIN
  -- Only the service role (used by the Paystack webhook) may invoke this.
  IF current_setting('role', true) <> 'service_role' THEN
    RAISE EXCEPTION 'Access denied';
  END IF;

  -- Lock the target row to prevent concurrent webhook double-processing
  SELECT * INTO _order
  FROM public.orders
  WHERE id = _order_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Order not found: %', _order_id;
  END IF;

  -- Idempotency: already paid → return as-is, do nothing
  IF _order.payment_status = 'paid' THEN
    RETURN _order;
  END IF;

  -- Guard: if this reference was already consumed by a different order, refuse
  SELECT * INTO _existing
  FROM public.orders
  WHERE payment_reference = _reference
    AND id <> _order_id
  LIMIT 1;

  IF FOUND THEN
    RAISE EXCEPTION 'Payment reference % already applied to a different order', _reference;
  END IF;

  UPDATE public.orders
  SET payment_status = 'paid',
      payment_reference = _reference,
      paid_at = now(),
      updated_at = now()
  WHERE id = _order_id
    AND payment_status <> 'paid'
  RETURNING * INTO _order;

  IF FOUND THEN
    UPDATE public.products SET is_sold = true WHERE id = _order.product_id;
  END IF;

  RETURN _order;
END;
$function$;