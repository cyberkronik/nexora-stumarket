
CREATE OR REPLACE FUNCTION public.notify_on_new_order()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  -- Only create notification if seller_id is a valid uuid
  IF NEW.seller_id IS NOT NULL AND NEW.seller_id ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' THEN
    INSERT INTO public.notifications (user_id, type, title, message, link)
    VALUES (
      NEW.seller_id::uuid,
      'order_new',
      '🛒 New Order!',
      NEW.buyer_name || ' ordered ' || NEW.product_title,
      '/seller-dashboard'
    );
  END IF;
  RETURN NEW;
END;
$function$;
