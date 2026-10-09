-- =========================================================
-- 1. Harden the RPC: enforce that the path is scoped to auth.uid()
-- =========================================================
create or replace function public.submit_seller_verification(
  _front_path text,
  _back_path text
)
returns public.seller_verifications
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  result public.seller_verifications;
begin
  if uid is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;

  -- Caller may only reference files inside their own folder.
  if _front_path is null
     or _front_path not like uid::text || '/%' then
    raise exception 'invalid front path' using errcode = '42501';
  end if;

  if _back_path is not null
     and _back_path not like uid::text || '/%' then
    raise exception 'invalid back path' using errcode = '42501';
  end if;

  insert into public.seller_verifications (
    user_id, front_image_path, back_image_path, status, reviewer_notes, updated_at
  )
  values (uid, _front_path, _back_path, 'pending', null, now())
  on conflict (user_id) do update
    set front_image_path = excluded.front_image_path,
        back_image_path  = excluded.back_image_path,
        status           = 'pending',
        reviewer_notes   = null,
        updated_at       = now()
  returning * into result;

  return result;
end;
$$;

revoke all on function public.submit_seller_verification(text, text) from public;
grant execute on function public.submit_seller_verification(text, text) to authenticated;


-- =========================================================
-- 2. RLS on seller_verifications
--    (Assume the table already has RLS enabled; ensure policies exist.)
-- =========================================================
alter table public.seller_verifications enable row level security;

drop policy if exists "select own verifications" on public.seller_verifications;
create policy "select own verifications"
on public.seller_verifications for select
using (user_id = auth.uid());

drop policy if exists "insert own verifications" on public.seller_verifications;
create policy "insert own verifications"
on public.seller_verifications for insert
with check (user_id = auth.uid());

drop policy if exists "update own verifications" on public.seller_verifications;
create policy "update own verifications"
on public.seller_verifications for update
using (user_id = auth.uid())
with check (user_id = auth.uid());

-- Admins (however you model them) can see/update all rows.
-- Example: assume there's a helper public.is_admin(uuid).
-- drop policy if exists "admins read all verifications" on public.seller_verifications;
-- create policy "admins read all verifications"
-- on public.seller_verifications for select
-- using (public.is_admin(auth.uid()));


-- =========================================================
-- 3. Trigger: impossible to persist a mismatched path
-- =========================================================
create or replace function public.enforce_verification_path_owner()
returns trigger
language plpgsql
as $$
begin
  if new.front_image_path is null
     or new.front_image_path not like new.user_id::text || '/%' then
    raise exception 'front_image_path must be scoped to user_id'
      using errcode = '42501';
  end if;

  if new.back_image_path is not null
     and new.back_image_path not like new.user_id::text || '/%' then
    raise exception 'back_image_path must be scoped to user_id'
      using errcode = '42501';
  end if;

  return new;
end;
$$;

drop trigger if exists trg_enforce_verification_path_owner on public.seller_verifications;
create trigger trg_enforce_verification_path_owner
before insert or update on public.seller_verifications
for each row execute function public.enforce_verification_path_owner();


-- =========================================================
-- 4. RLS on storage.objects for the student-ids bucket
-- =========================================================
-- Ensure the bucket is private.
update storage.buckets set public = false where id = 'student-ids';

drop policy if exists "student ids: insert own folder" on storage.objects;
create policy "student ids: insert own folder"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'student-ids'
  and (storage.foldername(name))[1] = auth.uid()::text
);

drop policy if exists "student ids: select own folder" on storage.objects;
create policy "student ids: select own folder"
on storage.objects for select to authenticated
using (
  bucket_id = 'student-ids'
  and (storage.foldername(name))[1] = auth.uid()::text
);

drop policy if exists "student ids: update own folder" on storage.objects;
create policy "student ids: update own folder"
on storage.objects for update to authenticated
using (
  bucket_id = 'student-ids'
  and (storage.foldername(name))[1] = auth.uid()::text
)
with check (
  bucket_id = 'student-ids'
  and (storage.foldername(name))[1] = auth.uid()::text
);

drop policy if exists "student ids: delete own folder" on storage.objects;
create policy "student ids: delete own folder"
on storage.objects for delete to authenticated
using (
  bucket_id = 'student-ids'
  and (storage.foldername(name))[1] = auth.uid()::text
);