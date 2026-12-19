begin;

-- The SQL definition below is the single workspace domain setting.
create or replace function public.workspace_domain()
returns text language sql stable set search_path = ''
as $$ select 'hbplus.fit'::text $$;

revoke all on function public.workspace_domain() from public;
grant execute on function public.workspace_domain() to anon, authenticated, supabase_auth_admin;

create or replace function public.workspace_signup(event jsonb)
returns jsonb language plpgsql set search_path = ''
as $$
declare
  email text := lower(coalesce(event #>> '{user,email}', ''));
begin
  if coalesce(event #>> '{user,app_metadata,provider}', '') <> 'google'
     or email !~ '^[^@]+@[^@]+$'
     or split_part(email, '@', 2) <> public.workspace_domain()
  then
    return jsonb_build_object('error', jsonb_build_object(
      'http_code', 403, 'message', 'Access restricted. Please login using your official domain email.'
    ));
  end if;
  return '{}'::jsonb;
end;
$$;

create or replace function private.is_member(member_id uuid)
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from auth.identities i
    join auth.users u on u.id = i.user_id
    where i.user_id = member_id and i.provider = 'google'
      and i.identity_data->>'email_verified' = 'true'
      and lower(i.identity_data->>'email') = lower(u.email)
      and u.email ~ '^[^@]+@[^@]+$'
      and split_part(lower(u.email), '@', 2) = public.workspace_domain()
  );
$$;
commit;

