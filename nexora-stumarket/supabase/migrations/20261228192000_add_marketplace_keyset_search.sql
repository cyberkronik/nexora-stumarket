CREATE SCHEMA IF NOT EXISTS extensions;
CREATE EXTENSION IF NOT EXISTS pg_trgm WITH SCHEMA extensions;

DO $$
DECLARE
  trigram_schema TEXT;
BEGIN
  SELECT n.nspname
  INTO trigram_schema
  FROM pg_extension e
  JOIN pg_namespace n ON n.oid = e.extnamespace
  WHERE e.extname = 'pg_trgm';

  EXECUTE format(
    'CREATE INDEX IF NOT EXISTS idx_products_title_trgm ON public.products USING GIN (title %I.gin_trgm_ops)',
    trigram_schema
  );
  EXECUTE format(
    'CREATE INDEX IF NOT EXISTS idx_products_description_trgm ON public.products USING GIN (description %I.gin_trgm_ops)',
    trigram_schema
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.search_marketplace_products(
  _search TEXT DEFAULT NULL,
  _category TEXT DEFAULT NULL,
  _conditions TEXT[] DEFAULT NULL,
  _min_price NUMERIC DEFAULT NULL,
  _max_price NUMERIC DEFAULT NULL,
  _sort TEXT DEFAULT 'newest',
  _cursor_created_at TIMESTAMPTZ DEFAULT NULL,
  _cursor_price NUMERIC DEFAULT NULL,
  _cursor_id TEXT DEFAULT NULL,
  _page_size INTEGER DEFAULT 24
)
RETURNS TABLE (
  id TEXT,
  title TEXT,
  description TEXT,
  price NUMERIC,
  currency TEXT,
  category TEXT,
  condition TEXT,
  images TEXT[],
  seller_id TEXT,
  seller_name TEXT,
  is_sold BOOLEAN,
  created_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ
)
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = ''
AS $$
  WITH filtered AS (
    SELECT p.*
    FROM public.products AS p
    WHERE NOT p.is_sold
      AND (_category IS NULL OR p.category = _category)
      AND (
        _conditions IS NULL
        OR cardinality(_conditions) = 0
        OR p.condition = ANY(_conditions)
      )
      AND (_min_price IS NULL OR p.price >= _min_price)
      AND (_max_price IS NULL OR p.price <= _max_price)
      AND (
        _search IS NULL
        OR p.title ILIKE '%' || _search || '%'
        OR p.description ILIKE '%' || _search || '%'
      )
  )
  SELECT
    p.id,
    p.title,
    p.description,
    p.price,
    p.currency,
    p.category,
    p.condition,
    p.images,
    p.seller_id,
    p.seller_name,
    p.is_sold,
    p.created_at,
    p.updated_at
  FROM filtered AS p
  WHERE _cursor_id IS NULL
    OR CASE
      WHEN _sort = 'price-asc' THEN
        _cursor_price IS NOT NULL AND (p.price, p.id) > (_cursor_price, _cursor_id)
      WHEN _sort = 'price-desc' THEN
        _cursor_price IS NOT NULL AND (p.price, p.id) < (_cursor_price, _cursor_id)
      ELSE
        _cursor_created_at IS NOT NULL
        AND (p.created_at, p.id) < (_cursor_created_at, _cursor_id)
    END
  ORDER BY
    CASE WHEN _sort = 'price-asc' THEN p.price END ASC,
    CASE WHEN _sort = 'price-desc' THEN p.price END DESC,
    CASE WHEN _sort NOT IN ('price-asc', 'price-desc') THEN p.created_at END DESC,
    CASE WHEN _sort = 'price-asc' THEN p.id END ASC,
    CASE WHEN _sort = 'price-desc' THEN p.id END DESC,
    CASE WHEN _sort NOT IN ('price-asc', 'price-desc') THEN p.id END DESC
  LIMIT GREATEST(1, LEAST(COALESCE(_page_size, 24), 100));
$$;

REVOKE ALL ON FUNCTION public.search_marketplace_products(
  TEXT, TEXT, TEXT[], NUMERIC, NUMERIC, TEXT, TIMESTAMPTZ, NUMERIC, TEXT, INTEGER
) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.search_marketplace_products(
  TEXT, TEXT, TEXT[], NUMERIC, NUMERIC, TEXT, TIMESTAMPTZ, NUMERIC, TEXT, INTEGER
) TO anon, authenticated;
