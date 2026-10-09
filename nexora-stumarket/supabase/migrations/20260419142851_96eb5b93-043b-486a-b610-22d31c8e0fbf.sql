-- Add payment tracking columns to orders
ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS payment_status text NOT NULL DEFAULT 'unpaid',
  ADD COLUMN IF NOT EXISTS payment_reference text,
  ADD COLUMN IF NOT EXISTS paid_at timestamptz;

CREATE INDEX IF NOT EXISTS idx_orders_payment_reference ON public.orders(payment_reference);

-- Create a pending order before redirecting to Paystack.
-- Returns the order so the edge function can use its id as the Paystack reference.
CREATE OR REPLACE FUNCTION public.create_pending_order(_product_id text)
RETURNS public.orders
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  _product public.products%ROWTYPE;
  _buyer_name text;
  _new_order public.orders%ROWTYPE;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  SELECT * INTO _product FROM public.products WHERE id = _product_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Product not found';
  END IF;
  IF _product.is_sold THEN
    RAISE EXCEPTION 'Product is no longer available';
  END IF;

  SELECT COALESCE(NULLIF(full_name, ''), email, 'Anonymous')
    INTO _buyer_name
    FROM public.profiles
    WHERE id = auth.uid();

  INSERT INTO public.orders (
    product_id, product_title, seller_id, seller_name,
    amount, currency, buyer_id, buyer_name,
    status, payment_status
  )
  VALUES (
    _product.id, _product.title, _product.seller_id, _product.seller_name,
    _product.price, _product.currency, auth.uid(), COALESCE(_buyer_name, 'Anonymous'),
    'pending', 'unpaid'
  )
  RETURNING * INTO _new_order;

  RETURN _new_order;
END;
$function$;

-- Mark an order as paid. Intended to be called only by the Paystack webhook
-- using the service role key (which bypasses RLS). Idempotent.
CREATE OR REPLACE FUNCTION public.mark_order_paid(_order_id uuid, _reference text)
RETURNS public.orders
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  _order public.orders%ROWTYPE;
BEGIN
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