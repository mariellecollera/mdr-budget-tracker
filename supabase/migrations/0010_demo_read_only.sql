-- The demo account is shared by everyone who clicks "Try the demo", and its
-- password ships with the app. It can read its sample data and nothing else.

-- True when the signed-in user is marked as the demo account. app_metadata can
-- only be changed with the service role or in SQL, never by the user.
create function public.is_demo_user()
returns boolean
language sql
stable
security invoker
set search_path = ''
as $$
  select coalesce((select auth.jwt()) -> 'app_metadata' ->> 'demo', '') = 'true';
$$;

revoke execute on function public.is_demo_user() from public, anon;
grant execute on function public.is_demo_user() to authenticated, service_role;

-- Restrictive policies are combined with AND, so they narrow the "own rows"
-- policies from 0006 for writes and leave reading alone. pay_bill and
-- delete_all_transactions are security invoker, so these apply to them too.
create policy "demo cannot update profile" on public.profiles
  as restrictive for update to authenticated
  using (not (select public.is_demo_user()))
  with check (not (select public.is_demo_user()));

create policy "demo cannot add bills" on public.bills
  as restrictive for insert to authenticated
  with check (not (select public.is_demo_user()));

create policy "demo cannot update bills" on public.bills
  as restrictive for update to authenticated
  using (not (select public.is_demo_user()))
  with check (not (select public.is_demo_user()));

create policy "demo cannot delete bills" on public.bills
  as restrictive for delete to authenticated
  using (not (select public.is_demo_user()));

create policy "demo cannot add transactions" on public.transactions
  as restrictive for insert to authenticated
  with check (not (select public.is_demo_user()));

create policy "demo cannot update transactions" on public.transactions
  as restrictive for update to authenticated
  using (not (select public.is_demo_user()))
  with check (not (select public.is_demo_user()));

create policy "demo cannot delete transactions" on public.transactions
  as restrictive for delete to authenticated
  using (not (select public.is_demo_user()));

-- Row Level Security doesn't cover the auth service, which would let a visitor
-- change the demo's password or email and lock everyone else out, or store
-- data in its metadata, which every later session would carry.
create function public.protect_demo_account()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if old.raw_app_meta_data ->> 'demo' = 'true'
    and (
      new.encrypted_password is distinct from old.encrypted_password
      or new.email is distinct from old.email
      or new.email_change is distinct from old.email_change
      or new.phone is distinct from old.phone
      or new.phone_change is distinct from old.phone_change
      or new.raw_user_meta_data is distinct from old.raw_user_meta_data
    )
  then
    raise exception 'The demo account cannot be changed';
  end if;
  return new;
end;
$$;

revoke execute on function public.protect_demo_account()
  from public, anon, authenticated;

create trigger protect_demo_account
  before update on auth.users
  for each row execute function public.protect_demo_account();
