
-- 1) Lock down mark_order_paid: only service role (webhook) may call it
REVOKE ALL ON FUNCTION public.mark_order_paid(uuid, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.mark_order_paid(uuid, text) FROM authenticated;
REVOKE ALL ON FUNCTION public.mark_order_paid(uuid, text) FROM anon;

CREATE OR REPLACE FUNCTION public.mark_order_paid(_order_id uuid, _reference text)
 RETURNS orders
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  _order public.orders%ROWTYPE;
BEGIN
  -- Only the service role (used by the Paystack webhook) may invoke this.
  IF current_setting('role', true) <> 'service_role' THEN
    RAISE EXCEPTION 'Access denied';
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
  ELSE
    SELECT * INTO _order FROM public.orders WHERE id = _order_id;
  END IF;

  RETURN _order;
END;
$function$;

-- 2) Remove broad profile exposure; expose only safe seller fields via a view
DROP POLICY IF EXISTS "Public can read seller business info" ON public.profiles;

CREATE OR REPLACE VIEW public.public_seller_profiles
WITH (security_invoker = true) AS
SELECT id, full_name, business_name, university
FROM public.profiles
WHERE role = 'seller';

GRANT SELECT ON public.public_seller_profiles TO authenticated, anon;

-- 3) Harden role self-change check with explicit subquery (defense-in-depth;
--    trigger prevent_role_self_change still blocks non-admin role changes)
DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
CREATE POLICY "Users can update own profile"
ON public.profiles
FOR UPDATE
TO authenticated
USING (auth.uid() = id)
WITH CHECK (
  auth.uid() = id
  AND role = (SELECT role FROM public.profiles WHERE id = auth.uid())
);

-- 4) Replace buyer cancel UPDATE policy with a status-only RPC
DROP POLICY IF EXISTS "Buyer can cancel pending order" ON public.orders;

CREATE OR REPLACE FUNCTION public.buyer_cancel_order(_order_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  UPDATE public.orders
  SET status = 'cancelled', updated_at = now()
  WHERE id = _order_id
    AND buyer_id = auth.uid()
    AND status = 'pending';

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Order not found or not cancellable';
  END IF;
END;
$$;
