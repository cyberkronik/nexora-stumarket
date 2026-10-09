
-- =====================================================
-- 1. PRODUCTS CATALOG (authoritative pricing)
-- =====================================================
CREATE TABLE IF NOT EXISTS public.products (
  id text PRIMARY KEY,
  title text NOT NULL,
  price numeric NOT NULL CHECK (price >= 0),
  currency text NOT NULL DEFAULT 'ZAR',
  seller_id text NOT NULL,
  seller_name text NOT NULL,
  is_sold boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone authenticated can read products"
  ON public.products FOR SELECT TO authenticated
  USING (true);

-- Seed mock products so existing checkout flow keeps working
INSERT INTO public.products (id, title, price, currency, seller_id, seller_name) VALUES
  ('1',  'iPhone 14 Pro Max - 256GB',      14500, 'ZAR', '1', 'Thandi Moyo'),
  ('2',  'Braided Wig - 28 inches',         1200, 'ZAR', '2', 'Sipho Dlamini'),
  ('3',  'Vintage Denim Jacket - Size M',    450, 'ZAR', '1', 'Thandi Moyo'),
  ('4',  'Samsung Galaxy Buds2 Pro',        1800, 'ZAR', '4', 'Ntando Xulu'),
  ('5',  'Nike Air Force 1 - Size 9',       1600, 'ZAR', '5', 'John van der Merwe'),
  ('6',  'Logitech MX Master 3S Mouse',     1400, 'ZAR', '6', 'Buhlebuzile Burns'),
  ('7',  'Soft Fluffy Bedroom Mat',          180, 'ZAR', '4', 'Ntando Xulu'),
  ('8',  'Portable Fan Heater 2000W',        600, 'ZAR', '5', 'John van der Merwe'),
  ('9',  'Samsung Galaxy S24+ 256GB',      16500, 'ZAR', '6', 'Buhlebuzile Burns'),
  ('10', 'PS5 Slim Console 1TB',            8500, 'ZAR', '4', 'Ntando Xulu')
ON CONFLICT (id) DO NOTHING;

-- =====================================================
-- 2. SECURE ORDER CREATION RPC
-- =====================================================
CREATE OR REPLACE FUNCTION public.create_order(_product_id text)
RETURNS public.orders
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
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
    amount, currency, buyer_id, buyer_name
  )
  VALUES (
    _product.id, _product.title, _product.seller_id, _product.seller_name,
    _product.price, _product.currency, auth.uid(), COALESCE(_buyer_name, 'Anonymous')
  )
  RETURNING * INTO _new_order;

  RETURN _new_order;
END;
$$;

REVOKE ALL ON FUNCTION public.create_order(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.create_order(text) TO authenticated;

-- Drop the insecure direct INSERT policy on orders
DROP POLICY IF EXISTS "Authenticated users can create orders" ON public.orders;

-- =====================================================
-- 3. REALTIME SUBSCRIPTION AUTHORIZATION
-- =====================================================

DROP POLICY IF EXISTS "Users can subscribe to own topic" ON realtime.messages;
CREATE POLICY "Users can subscribe to own topic"
  ON realtime.messages
  FOR SELECT
  TO authenticated
  USING (
    -- Allow only when the channel topic equals the user's id
    realtime.topic() = auth.uid()::text
  );

-- =====================================================
-- 4. AVATAR STORAGE TIGHTENING
-- =====================================================
DROP POLICY IF EXISTS "Avatar images are publicly accessible" ON storage.objects;
DROP POLICY IF EXISTS "Users can view own avatar" ON storage.objects;
DROP POLICY IF EXISTS "Users can delete own avatar" ON storage.objects;

CREATE POLICY "Users can view own avatar"
  ON storage.objects FOR SELECT TO authenticated
  USING (
    bucket_id = 'avatars'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

CREATE POLICY "Users can delete own avatar"
  ON storage.objects FOR DELETE TO authenticated
  USING (
    bucket_id = 'avatars'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

-- =====================================================
-- 5. ROLE IMMUTABILITY TRIGGER (defense in depth)
-- =====================================================
CREATE OR REPLACE FUNCTION public.prevent_role_self_change()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.role IS DISTINCT FROM OLD.role THEN
    -- Allow role change only if the caller is an admin (admin_update_role uses SECURITY DEFINER and bypasses)
    -- This trigger blocks any normal-user UPDATE that tries to change role.
    IF NOT public.is_admin() THEN
      RAISE EXCEPTION 'Role changes are not permitted';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS profiles_prevent_role_change ON public.profiles;
CREATE TRIGGER profiles_prevent_role_change
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_role_self_change();
