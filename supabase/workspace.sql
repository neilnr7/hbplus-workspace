begin;

create schema if not exists private;

-- Read provider-managed Google identity fields. User-editable metadata never grants access.
create or replace function private.is_member(member_id uuid)
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (
    select 1
    from auth.identities i
    join auth.users u on u.id = i.user_id
    where i.user_id = member_id
      and i.provider = 'google'
      and i.identity_data->>'email_verified' = 'true'
      and lower(i.identity_data->>'email') = lower(u.email)
      and lower(u.email) ~ '^[^@]+@hbplus[.]fit$'
  );
$$;

create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  email text not null,
  role text not null default 'user' check (role in ('user', 'admin'))
);
alter table public.profiles enable row level security;
revoke all on public.profiles from public, anon, authenticated;
grant select on public.profiles to authenticated;

create function private.is_admin()
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

revoke all on function private.is_member(uuid), private.is_admin() from public, anon;
grant usage on schema private to authenticated;
grant execute on function private.is_member(uuid), private.is_admin() to authenticated;

create policy read_profiles on public.profiles for select to authenticated
using (
  (select private.is_member(auth.uid()))
  and (id = (select auth.uid()) or (select private.is_admin()))
);

-- Enable this as the Custom Access Token hook in Supabase Auth.
create function public.workspace_token(event jsonb)
returns jsonb
language plpgsql security definer
set search_path = ''
as $$
declare
  member_id uuid := (event->>'user_id')::uuid;
begin
  if not private.is_member(member_id)
     or event->>'authentication_method' not in ('oauth', 'token_refresh')
  then
    return jsonb_build_object(
      'error', jsonb_build_object(
        'http_code', 403,
        'message', 'Access restricted. Please login using your official domain email.'
      )
    );
  end if;

  insert into public.profiles(id, email)
  select id, email
  from auth.users
  where id = member_id
  on conflict (id) do update set email = excluded.email;

  return jsonb_build_object('claims', event->'claims');
end;
$$;

revoke all on function public.workspace_token(jsonb) from public, anon, authenticated;
grant execute on function public.workspace_token(jsonb) to supabase_auth_admin;

commit;

