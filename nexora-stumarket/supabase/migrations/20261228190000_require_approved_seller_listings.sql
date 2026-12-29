-- Only currently approved sellers may create or manage marketplace listings.
CREATE INDEX IF NOT EXISTS idx_products_active_created_at
  ON public.products (created_at DESC)
  WHERE is_sold = false;

CREATE INDEX IF NOT EXISTS idx_products_active_price
  ON public.products (price)
  WHERE is_sold = false;

CREATE INDEX IF NOT EXISTS idx_products_active_category_created_at
  ON public.products (category, created_at DESC)
  WHERE is_sold = false;

DROP POLICY IF EXISTS "Sellers can create their own listings" ON public.products;
CREATE POLICY "Sellers can create their own listings"
  ON public.products
  FOR INSERT
  TO authenticated
  WITH CHECK (
    seller_id = (SELECT auth.uid())::text
    AND (
      public.is_admin()
      OR EXISTS (
        SELECT 1
        FROM public.profiles p
        JOIN public.seller_verifications v ON v.user_id = p.id
        WHERE p.id = (SELECT auth.uid())
          AND p.role = 'seller'
          AND v.status = 'approved'
      )
    )
  );

DROP POLICY IF EXISTS "Sellers can update their own listings" ON public.products;
CREATE POLICY "Sellers can update their own listings"
  ON public.products
  FOR UPDATE
  TO authenticated
  USING (
    public.is_admin()
    OR (
      seller_id = (SELECT auth.uid())::text
      AND EXISTS (
        SELECT 1
        FROM public.profiles p
        JOIN public.seller_verifications v ON v.user_id = p.id
        WHERE p.id = (SELECT auth.uid())
          AND p.role = 'seller'
          AND v.status = 'approved'
      )
    )
  )
  WITH CHECK (
    public.is_admin()
    OR (
      seller_id = (SELECT auth.uid())::text
      AND EXISTS (
        SELECT 1
        FROM public.profiles p
        JOIN public.seller_verifications v ON v.user_id = p.id
        WHERE p.id = (SELECT auth.uid())
          AND p.role = 'seller'
          AND v.status = 'approved'
      )
    )
  );

DROP POLICY IF EXISTS "Sellers can delete their own listings" ON public.products;
CREATE POLICY "Sellers can delete their own listings"
  ON public.products
  FOR DELETE
  TO authenticated
  USING (
    public.is_admin()
    OR (
      seller_id = (SELECT auth.uid())::text
      AND EXISTS (
        SELECT 1
        FROM public.profiles p
        JOIN public.seller_verifications v ON v.user_id = p.id
        WHERE p.id = (SELECT auth.uid())
          AND p.role = 'seller'
          AND v.status = 'approved'
      )
    )
  );
