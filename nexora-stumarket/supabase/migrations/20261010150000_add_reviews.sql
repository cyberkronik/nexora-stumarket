-- ============================================================
-- Seller reviews
-- ============================================================

create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  seller_id uuid not null references auth.users(id) on delete cascade,
  buyer_id uuid not null references auth.users(id) on delete cascade,
  order_id uuid not null references public.orders(id) on delete cascade,
  rating integer not null check (rating between 1 and 5),
  comment text not null default '',
  created_at timestamptz not null default now(),
  unique (order_id)  -- one review per completed order
);

create index if not exists idx_reviews_seller
  on public.reviews(seller_id, created_at desc);

create index if not exists idx_reviews_buyer
  on public.reviews(buyer_id);

-- ============================================================
-- RLS
-- ============================================================

alter table public.reviews enable row level security;

-- Anyone can read reviews
drop policy if exists "Reviews are viewable by everyone" on public.reviews;
create policy "Reviews are viewable by everyone"
  on public.reviews for select
  to anon, authenticated
  using (true);

-- Only the buyer of a completed order can insert a review for its seller
drop policy if exists "Buyers can review completed orders" on public.reviews;
create policy "Buyers can review completed orders"
  on public.reviews for insert
  to authenticated
  with check (
    buyer_id = (select auth.uid())
    and exists (
      select 1
      from public.orders o
      where o.id = order_id
        and o.buyer_id = (select auth.uid())
        and o.seller_id = reviews.seller_id::text
        and o.status = 'confirmed'
    )
  );

-- Buyer can update/delete their own review
drop policy if exists "Buyers can update own reviews" on public.reviews;
create policy "Buyers can update own reviews"
  on public.reviews for update
  to authenticated
  using (buyer_id = (select auth.uid()))
  with check (buyer_id = (select auth.uid()));

drop policy if exists "Buyers can delete own reviews" on public.reviews;
create policy "Buyers can delete own reviews"
  on public.reviews for delete
  to authenticated
  using (buyer_id = (select auth.uid()));

-- ============================================================
-- Aggregate seller ratings on profiles (denormalized, fast reads)
-- ============================================================

alter table public.profiles
  add column if not exists rating_avg numeric not null default 0,
  add column if not exists review_count integer not null default 0;

create or replace function public.refresh_seller_rating()
returns trigger
language plpgsql
security definer
set search_path = 'public'
as $function$
declare
  _seller uuid;
begin
  _seller := coalesce(new.seller_id, old.seller_id);

  update public.profiles
  set
    rating_avg = coalesce((
      select round(avg(rating)::numeric, 1)
      from public.reviews
      where seller_id = _seller
    ), 0),
    review_count = (
      select count(*)
      from public.reviews
      where seller_id = _seller
    )
  where id = _seller;

  return coalesce(new, old);
end;
$function$;

drop trigger if exists on_review_change_refresh_rating on public.reviews;
create trigger on_review_change_refresh_rating
  after insert or update or delete on public.reviews
  for each row
  execute function public.refresh_seller_rating();

-- ============================================================
-- Realtime (optional — for live rating updates)
-- ============================================================

alter publication supabase_realtime add table public.reviews;