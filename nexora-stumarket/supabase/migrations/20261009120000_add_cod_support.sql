-- ============================================================
-- Cash on Delivery (COD) support
-- Fee: 0% on COD for launch (introduce 5% later with notice)
-- ============================================================

-- 1. Add payment_method column to orders
alter table public.orders
  add column if not exists payment_method text not null default 'paystack'
  check (payment_method in ('paystack', 'cod'));

create index if not exists idx_orders_payment_method
  on public.orders(payment_method)
  where payment_method = 'cod';

-- ============================================================
-- 2. create_cod_order RPC (mirrors create_pending_order)
-- ============================================================
create or replace function public.create_cod_order(_product_id text)
returns public.orders
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  _product public.products%rowtype;
  _buyer_name text;
  _new_order public.orders%rowtype;
begin
  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;

  select * into _product from public.products where id = _product_id;
  if not found then
    raise exception 'Product not found';
  end if;
  if _product.is_sold then
    raise exception 'Product is no longer available';
  end if;
  if _product.seller_id = auth.uid()::text then
    raise exception 'Cannot buy your own item';
  end if;

  select coalesce(nullif(full_name, ''), email, 'Anonymous')
    into _buyer_name
    from public.profiles
    where id = auth.uid();

  insert into public.orders (
    product_id, product_title, seller_id, seller_name,
    amount, currency, buyer_id, buyer_name,
    status, payment_status, payment_method
  )
  values (
    _product.id, _product.title, _product.seller_id, _product.seller_name,
    _product.price, _product.currency, auth.uid(), coalesce(_buyer_name, 'Anonymous'),
    'pending', 'unpaid', 'cod'
  )
  returning * into _new_order;

  return _new_order;
end;
$function$;

grant execute on function public.create_cod_order(text) to authenticated;

-- ============================================================
-- 3. Update verify_order_by_code to accept COD orders
-- ============================================================
create or replace function public.verify_order_by_code(
  _order_id uuid default null,
  _order_code text default null
)
returns public.orders
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  _order public.orders%rowtype;
  _uid uuid := auth.uid();
  _seller_is_uuid boolean;
  _is_cod boolean;
begin
  if _uid is null then
    raise exception 'Authentication required';
  end if;

  if _order_id is null and (_order_code is null or btrim(_order_code) = '') then
    raise exception 'No order code provided';
  end if;

  select * into _order
  from public.orders
  where (_order_id is null or id = _order_id)
    and (_order_code is null or lower(order_code) = lower(btrim(_order_code)))
  order by created_at desc
  limit 1
  for update;

  if not found then
    raise exception 'Order not found';
  end if;

  _seller_is_uuid := _order.seller_id ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$';
  _is_cod := _order.payment_method = 'cod';

  -- Authorisation
  if not (
    (_seller_is_uuid and _order.seller_id = _uid::text)
    or public.is_admin()
    or (not _seller_is_uuid and public.get_own_role(_uid) in ('seller', 'admin'))
  ) then
    raise exception 'You are not the seller for this order';
  end if;

  if _order.status = 'confirmed' or _order.verified_at is not null then
    raise exception 'This order has already been verified';
  end if;

  if _order.status in ('cancelled', 'refunded') then
    raise exception 'This order was cancelled and cannot be verified';
  end if;

  -- Only reject unpaid orders if they are NOT cash on delivery
  if not _is_cod and _order.payment_status <> 'paid' then
    raise exception 'This order has not been paid yet';
  end if;

  -- For COD: mark as paid when the QR is scanned (cash handed over)
  if _is_cod then
    update public.orders
    set status = 'confirmed',
        payment_status = 'paid',
        paid_at = now(),
        payment_reference = coalesce(payment_reference, order_code),
        verified_at = now(),
        updated_at = now()
    where id = _order.id
    returning * into _order;
  else
    update public.orders
    set status = 'confirmed',
        verified_at = now(),
        updated_at = now()
    where id = _order.id
    returning * into _order;
  end if;

  return _order;
end;
$function$;