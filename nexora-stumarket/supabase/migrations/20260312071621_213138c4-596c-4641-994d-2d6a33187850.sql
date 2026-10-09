
-- Create RPC for seller to confirm an order (only updates status + verified_at)
CREATE OR REPLACE FUNCTION public.seller_confirm_order(_order_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  UPDATE public.orders
  SET status = 'confirmed', verified_at = now()
  WHERE id = _order_id
    AND seller_id = auth.uid()::text
    AND status = 'pending';
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Order not found or not eligible for confirmation';
  END IF;
END;
$$;

-- Create RPC for seller to dispute an order
CREATE OR REPLACE FUNCTION public.seller_dispute_order(_order_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  UPDATE public.orders
  SET status = 'disputed'
  WHERE id = _order_id
    AND seller_id = auth.uid()::text
    AND status IN ('pending', 'confirmed');
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Order not found or not eligible for dispute';
  END IF;
END;
$$;

-- Drop the broad seller update policy
DROP POLICY IF EXISTS "Seller can update order" ON public.orders;
