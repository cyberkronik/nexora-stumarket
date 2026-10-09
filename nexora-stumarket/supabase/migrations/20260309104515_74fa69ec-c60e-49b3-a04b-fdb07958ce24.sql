
-- Drop the existing restrictive UPDATE policy
DROP POLICY IF EXISTS "Order participants can update" ON public.orders;

-- Seller can confirm/update orders (PERMISSIVE)
CREATE POLICY "Seller can update order"
ON public.orders
FOR UPDATE TO authenticated
USING (seller_id = (auth.uid())::text)
WITH CHECK (seller_id = (auth.uid())::text);

-- Buyer can only cancel their own pending orders (PERMISSIVE)
CREATE POLICY "Buyer can cancel pending order"
ON public.orders
FOR UPDATE TO authenticated
USING (auth.uid() = buyer_id AND status = 'pending')
WITH CHECK (auth.uid() = buyer_id AND status = 'cancelled');

-- Also fix the SELECT and INSERT policies from RESTRICTIVE to PERMISSIVE
DROP POLICY IF EXISTS "Buyers can read own orders" ON public.orders;
CREATE POLICY "Buyers can read own orders"
ON public.orders
FOR SELECT TO authenticated
USING ((auth.uid() = buyer_id) OR (seller_id = (auth.uid())::text));

DROP POLICY IF EXISTS "Authenticated users can create orders" ON public.orders;
CREATE POLICY "Authenticated users can create orders"
ON public.orders
FOR INSERT TO authenticated
WITH CHECK (auth.uid() = buyer_id);

-- Fix notifications policies from RESTRICTIVE to PERMISSIVE
DROP POLICY IF EXISTS "Users can read own notifications" ON public.notifications;
CREATE POLICY "Users can read own notifications"
ON public.notifications
FOR SELECT TO authenticated
USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update own notifications" ON public.notifications;
CREATE POLICY "Users can update own notifications"
ON public.notifications
FOR UPDATE TO authenticated
USING (auth.uid() = user_id);

-- Fix profiles policies from RESTRICTIVE to PERMISSIVE
DROP POLICY IF EXISTS "Users can read own profile" ON public.profiles;
CREATE POLICY "Users can read own profile"
ON public.profiles
FOR SELECT TO authenticated
USING (auth.uid() = id);

DROP POLICY IF EXISTS "Users can insert own profile" ON public.profiles;
CREATE POLICY "Users can insert own profile"
ON public.profiles
FOR INSERT TO authenticated
WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
CREATE POLICY "Users can update own profile"
ON public.profiles
FOR UPDATE TO authenticated
USING (auth.uid() = id)
WITH CHECK ((auth.uid() = id) AND (role = get_own_role(auth.uid())));

-- Fix user_settings policies from RESTRICTIVE to PERMISSIVE
DROP POLICY IF EXISTS "Users can read own settings" ON public.user_settings;
CREATE POLICY "Users can read own settings"
ON public.user_settings
FOR SELECT TO authenticated
USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert own settings" ON public.user_settings;
CREATE POLICY "Users can insert own settings"
ON public.user_settings
FOR INSERT TO authenticated
WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update own settings" ON public.user_settings;
CREATE POLICY "Users can update own settings"
ON public.user_settings
FOR UPDATE TO authenticated
USING (auth.uid() = user_id);

-- Fix wishlists policies from RESTRICTIVE to PERMISSIVE
DROP POLICY IF EXISTS "Users can read own wishlist" ON public.wishlists;
CREATE POLICY "Users can read own wishlist"
ON public.wishlists
FOR SELECT TO authenticated
USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert own wishlist" ON public.wishlists;
CREATE POLICY "Users can insert own wishlist"
ON public.wishlists
FOR INSERT TO authenticated
WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete own wishlist" ON public.wishlists;
CREATE POLICY "Users can delete own wishlist"
ON public.wishlists
FOR DELETE TO authenticated
USING (auth.uid() = user_id);
