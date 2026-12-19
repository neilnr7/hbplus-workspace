-- Enable as the Before User Created hook after applying workspace.sql.
create function public.workspace_signup(event jsonb)
returns jsonb
language plpgsql
set search_path = ''
as $$
begin
  if coalesce(event #>> '{user,app_metadata,provider}', '') <> 'google'
    or lower(coalesce(event #>> '{user,email}', '')) !~ '^[^@]+@hbplus[.]fit$'
  then
    return jsonb_build_object(
      'error', jsonb_build_object(
        'http_code', 403,
        'message', 'Access restricted. Please login using your official domain email.'
      )
    );
  end if;
  return '{}'::jsonb;
end;
$$;

revoke all on function public.workspace_signup(jsonb) from public, anon, authenticated;
grant execute on function public.workspace_signup(jsonb) to supabase_auth_admin;

