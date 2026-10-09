-- ============================================================
-- Product creation: extend schema + add seller RLS policies
-- ============================================================

-- 1. Add missing columns to products
alter table public.products
  add column if not exists description text not null default '',
  add column if not exists category text not null default 'gadgets',
  add column if not exists condition text not null default 'good',
  add column if not exists images text[] not null default '{}',
  add column if not exists updated_at timestamptz not null default now();

-- 2. Indexes
create index if not exists idx_products_category_active
  on public.products(category)
  where is_sold = false;

create index if not exists idx_products_seller
  on public.products(seller_id);

-- 3. Auto-update updated_at
create or replace function public.touch_products_updated_at()
returns trigger
language plpgsql
as $function$
begin
  new.updated_at := now();
  return new;
end;
$function$;

drop trigger if exists products_touch_updated_at on public.products;
create trigger products_touch_updated_at
  before update on public.products
  for each row
  execute function public.touch_products_updated_at();

-- 4. RLS policies for products
alter table public.products enable row level security;

drop policy if exists "Anyone authenticated can read products" on public.products;
drop policy if exists "Products are viewable by everyone" on public.products;
create policy "Products are viewable by everyone"
  on public.products
  for select
  to anon, authenticated
  using (true);

drop policy if exists "Sellers can create their own listings" on public.products;
create policy "Sellers can create their own listings"
  on public.products
  for insert
  to authenticated
  with check (
    seller_id = (select auth.uid())::text
    and exists (
      select 1 from public.profiles
      where id = (select auth.uid())
        and role in ('seller', 'admin')
    )
  );

drop policy if exists "Sellers can update their own listings" on public.products;
create policy "Sellers can update their own listings"
  on public.products
  for update
  to authenticated
  using (
    seller_id = (select auth.uid())::text
    or public.is_admin()
  )
  with check (
    seller_id = (select auth.uid())::text
    or public.is_admin()
  );

drop policy if exists "Sellers can delete their own listings" on public.products;
create policy "Sellers can delete their own listings"
  on public.products
  for delete
  to authenticated
  using (
    seller_id = (select auth.uid())::text
    or public.is_admin()
  );