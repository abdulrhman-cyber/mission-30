-- =============================================================================
-- MISSION 30 - 0004_complete_onboarding_permissions.sql
-- Ensures public.complete_onboarding exists with exact parameter names,
-- proper permissions for authenticated users, and reloads PostgREST cache.
-- Non-destructive: does NOT delete existing tables, data, or policies.
-- =============================================================================

create or replace function public.complete_onboarding(
  p_role public.user_role,
  p_full_name text,
  p_locale text default 'ar'
)
returns public.profiles
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_email text;
  v_avatar text;
  v_profile public.profiles;
begin
  if v_uid is null then
    raise exception 'Authentication required';
  end if;

  if p_role not in ('student', 'parent') then
    raise exception 'Invalid role selection. Administrator accounts cannot be self-assigned.';
  end if;

  if p_locale not in ('ar', 'en') then
    p_locale := 'ar';
  end if;

  select * into v_profile from public.profiles where id = v_uid;
  if found then
    return v_profile;
  end if;

  select email, raw_user_meta_data ->> 'avatar_url'
    into v_email, v_avatar
  from auth.users
  where id = v_uid;

  insert into public.profiles (id, email, full_name, avatar_url, role, locale)
  values (
    v_uid,
    coalesce(v_email, v_uid::text || '@unknown.local'),
    coalesce(nullif(trim(p_full_name), ''), split_part(coalesce(v_email, 'User'), '@', 1)),
    v_avatar,
    p_role,
    p_locale
  )
  returning * into v_profile;

  if p_role = 'student' then
    insert into public.students (id) values (v_uid) on conflict (id) do nothing;
  elsif p_role = 'parent' then
    insert into public.parents (id) values (v_uid) on conflict (id) do nothing;
  end if;

  insert into public.notification_preferences (user_id) values (v_uid) on conflict (user_id) do nothing;

  insert into public.activity_logs (actor_id, entity_type, entity_id, action, summary)
  values (v_uid, 'profile', v_uid, 'onboarding_completed', 'Account onboarded as ' || p_role::text);

  return v_profile;
end;
$$;

revoke all on function public.complete_onboarding(public.user_role, text, text) from public, anon;
grant execute on function public.complete_onboarding(public.user_role, text, text) to authenticated;

revoke all on function public.clone_master_plan_for_student(uuid, date) from public, anon;
grant execute on function public.clone_master_plan_for_student(uuid, date) to authenticated;

revoke all on function public.rollover_student_day(uuid, text) from public, anon;
grant execute on function public.rollover_student_day(uuid, text) to authenticated;

revoke all on function public.undo_rollover_operation(uuid) from public, anon;
grant execute on function public.undo_rollover_operation(uuid) to authenticated;

revoke all on function public.create_parent_invitation(integer) from public, anon;
grant execute on function public.create_parent_invitation(integer) to authenticated;

revoke all on function public.redeem_parent_invitation(text) from public, anon;
grant execute on function public.redeem_parent_invitation(text) to authenticated;

revoke all on function public.respond_to_parent_link(uuid, boolean) from public, anon;
grant execute on function public.respond_to_parent_link(uuid, boolean) to authenticated;

-- Reload PostgREST schema cache immediately
notify pgrst, 'reload schema';
