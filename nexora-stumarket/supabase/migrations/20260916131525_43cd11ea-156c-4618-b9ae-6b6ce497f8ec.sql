CREATE OR REPLACE FUNCTION public.verify_order_by_code(_order_id uuid DEFAULT NULL, _order_code text DEFAULT NULL)
RETURNS public.orders
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  _order public.orders%ROWTYPE;
  _uid uuid := auth.uid();
  _seller_is_uuid boolean;
BEGIN
  IF _uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  IF _order_id IS NULL AND (_order_code IS NULL OR btrim(_order_code) = '') THEN
    RAISE EXCEPTION 'No order code provided';
  END IF;

  SELECT * INTO _order
  FROM public.orders
  WHERE (_order_id IS NULL OR id = _order_id)
    AND (_order_code IS NULL OR lower(order_code) = lower(btrim(_order_code)))
  ORDER BY created_at DESC
  LIMIT 1
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Order not found';
  END IF;

  _seller_is_uuid := _order.seller_id ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$';

  -- Authorisation: real seller, admin, or (demo listings) any seller account
  IF NOT (
    (_seller_is_uuid AND _order.seller_id = _uid::text)
    OR public.is_admin()
    OR (NOT _seller_is_uuid AND public.get_own_role(_uid) IN ('seller', 'admin'))
  ) THEN
    RAISE EXCEPTION 'You are not the seller for this order';
  END IF;

  IF _order.status = 'confirmed' OR _order.verified_at IS NOT NULL THEN
    RAISE EXCEPTION 'This order has already been verified';
  END IF;

  IF _order.status IN ('cancelled', 'refunded') THEN
    RAISE EXCEPTION 'This order was cancelled and cannot be verified';
  END IF;

  IF _order.payment_status <> 'paid' THEN
    RAISE EXCEPTION 'This order has not been paid yet';
  END IF;

  UPDATE public.orders
  SET status = 'confirmed', verified_at = now(), updated_at = now()
  WHERE id = _order.id
  RETURNING * INTO _order;

  RETURN _order;
END;
$$;

REVOKE ALL ON FUNCTION public.verify_order_by_code(uuid, text) FROM public;
GRANT EXECUTE ON FUNCTION public.verify_order_by_code(uuid, text) TO authenticated;