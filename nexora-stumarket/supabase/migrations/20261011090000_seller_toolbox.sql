-- ============================================================
-- Seller toolbox: view tracking, my listings, bulk ops
-- ============================================================

-- 1. Track view counts per product
alter table public.products
  add column if not exists view_count integer not null default 0;

create index if not exists idx_products_view_count
  on public.products(view_count desc);

-- 2. RPC: increment a product's view count (called on product page load)
create or replace function public.increment_product_view(_product_id text)
returns void
language plpgsql
security definer
set search_path = 'public'
as $function$
begin
  update public.products
  set view_count = view_count + 1
  where id = _product_id;
end;
$function$;

grant execute on function public.increment_product_view(text) to anon, authenticated;

-- 3. RPC: get listing stats for a seller's product
-- Returns views, saves, chats in one call
create or replace function public.get_listing_stats(_product_id text)
returns jsonb
language plpgsql
security definer
set search_path = 'public'
as $function$
declare
  _views int;
  _saves int;
  _chats int;
begin
  select view_count into _views from public.products where id = _product_id;

  select count(*) into _saves
  from public.wishlists
  where product_id = _product_id;

  select count(*) into _chats
  from public.conversations
  where product_id = _product_id;

  return jsonb_build_object(
    'views', coalesce(_views, 0),
    'saves', coalesce(_saves, 0),
    'chats', coalesce(_chats, 0)
  );
end;
$function$;

grant execute on function public.get_listing_stats(text) to authenticated;

-- 4. RPC: bulk mark listings as sold
create or replace function public.bulk_mark_sold(_product_ids text[])
returns int
language plpgsql
security definer
set search_path = 'public'
as $function$
declare
  _count int;
begin
  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;

  update public.products
  set is_sold = true, updated_at = now()
  where id = any(_product_ids)
    and seller_id = auth.uid()::text;

  get diagnostics _count = row_count;
  return _count;
end;
$function$;

grant execute on function public.bulk_mark_sold(text[]) to authenticated;

-- 5. RPC: bulk delete listings
create or replace function public.bulk_delete_listings(_product_ids text[])
returns int
language plpgsql
security definer
set search_path = 'public'
as $function$
declare
  _count int;
begin
  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;

  delete from public.products
  where id = any(_product_ids)
    and seller_id = auth.uid()::text;

  get diagnostics _count = row_count;
  return _count;
end;
$function$;

grant execute on function public.bulk_delete_listings(text[]) to authenticated;

-- 6. RPC: bulk price adjustment (% change)
create or replace function public.bulk_adjust_price(_product_ids text[], _percent_change numeric)
returns int
language plpgsql
security definer
set search_path = 'public'
as $function$
declare
  _count int;
begin
  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;

  if _percent_change <= -100 then
    raise exception 'Cannot reduce price by 100%% or more';
  end if;

  update public.products
  set price = greatest(1, round(price * (1 + _percent_change / 100.0), 2)),
      updated_at = now()
  where id = any(_product_ids)
    and seller_id = auth.uid()::text;

  get diagnostics _count = row_count;
  return _count;
end;
$function$;

grant execute on function public.bulk_adjust_price(text[], numeric) to authenticated;

-- 7. RPC: price suggestion for a category
create or replace function public.get_price_suggestion(_category text)
returns jsonb
language plpgsql
security definer
set search_path = 'public'
as $function$
declare
  _min numeric;
  _max numeric;
  _median numeric;
  _count int;
begin
  select
    min(price),
    max(price),
    percentile_cont(0.5) within group (order by price),
    count(*)
  into _min, _max, _median, _count
  from public.products
  where category = _category and is_sold = false and price > 0;

  if _count = 0 then
    return null;
  end if;

  return jsonb_build_object(
    'min', _min,
    'max', _max,
    'median', _median,
    'sample_size', _count
  );
end;
$function$;

grant execute on function public.get_price_suggestion(text) to anon, authenticated;

-- 8. Enable realtime for products (view counts update live)
alter publication supabase_realtime add table public.products;