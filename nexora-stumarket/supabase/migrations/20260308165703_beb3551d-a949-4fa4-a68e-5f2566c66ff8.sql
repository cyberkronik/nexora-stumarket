
-- Wishlist table
CREATE TABLE public.wishlists (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  product_id text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, product_id)
);

ALTER TABLE public.wishlists ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can read own wishlist"
ON public.wishlists FOR SELECT TO authenticated
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own wishlist"
ON public.wishlists FOR INSERT TO authenticated
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own wishlist"
ON public.wishlists FOR DELETE TO authenticated
USING (auth.uid() = user_id);
