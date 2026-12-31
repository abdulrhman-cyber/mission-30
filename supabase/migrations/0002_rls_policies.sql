-- =============================================================================
-- MISSION 30 - 0002_rls_policies.sql
-- Strict Row Level Security policies for every table
-- =============================================================================

-- -----------------------------------------------------------------------------
-- HELPER FUNCTIONS (SECURITY DEFINER to avoid recursive RLS lookups)
-- -----------------------------------------------------------------------------
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and role = 'super_admin'
      and status = 'active'
  );
$$;

create or replace function public.is_active_user()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and status = 'active'
  );
$$;

create or replace function public.has_parent_access(target_student_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.parent_student_links l
    join public.profiles p on p.id = auth.uid()
    where l.parent_id = auth.uid()
      and l.student_id = target_student_id
      and l.status = 'active'
      and l.revoked_at is null
      and p.role = 'parent'
      and p.status = 'active'
  );
$$;

-- -----------------------------------------------------------------------------
-- ENABLE RLS ON ALL TABLES
-- -----------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.students enable row level security;
alter table public.parents enable row level security;
alter table public.subjects enable row level security;
alter table public.study_plans enable row level security;
alter table public.plan_versions enable row level security;
alter table public.plan_days enable row level security;
alter table public.task_templates enable row level security;
alter table public.student_plan_assignments enable row level security;
alter table public.student_plan_days enable row level security;
alter table public.tasks enable row level security;
alter table public.task_completions enable row level security;
alter table public.task_history enable row level security;
alter table public.rollover_operations enable row level security;
alter table public.parent_invitations enable row level security;
alter table public.parent_student_links enable row level security;
alter table public.encouragement_messages enable row level security;
alter table public.notes enable row level security;
alter table public.notifications enable row level security;
alter table public.notification_preferences enable row level security;
alter table public.activity_logs enable row level security;

-- -----------------------------------------------------------------------------
-- PROFILES
-- -----------------------------------------------------------------------------
create policy "profiles_select_own_or_linked_or_admin"
  on public.profiles for select
  using (
    id = auth.uid()
    or public.is_admin()
    or public.has_parent_access(id)
    or exists (
      select 1 from public.parent_student_links l
      where l.student_id = auth.uid()
        and l.parent_id = profiles.id
        and l.status in ('pending', 'active')
    )
  );

-- Users can update their own non-privileged profile fields (role/status guarded by trigger below)
create policy "profiles_update_own_or_admin"
  on public.profiles for update
  using (id = auth.uid() or public.is_admin())
  with check (id = auth.uid() or public.is_admin());

-- Direct client inserts must use complete_onboarding RPC (or admin)
create policy "profiles_insert_admin_only"
  on public.profiles for insert
  with check (public.is_admin());

create policy "profiles_delete_admin_only"
  on public.profiles for delete
  using (public.is_admin());

-- Prevent non-admin users from escalating their own role or changing status.
-- Allows trusted server/SQL-Editor roles (postgres, supabase_admin, service_role) when auth.uid() is null.
create or replace function public.prevent_role_escalation()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null and current_user in ('postgres', 'supabase_admin', 'service_role') then
    return new;
  end if;

  if not public.is_admin() then
    if new.role is distinct from old.role then
      raise exception 'Forbidden: role cannot be modified by user';
    end if;
    if new.status is distinct from old.status then
      raise exception 'Forbidden: account status cannot be modified by user';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_prevent_role_escalation on public.profiles;
create trigger trg_prevent_role_escalation
  before update on public.profiles
  for each row execute function public.prevent_role_escalation();

-- -----------------------------------------------------------------------------
-- STUDENTS & PARENTS
-- -----------------------------------------------------------------------------
create policy "students_select_own_parent_admin"
  on public.students for select
  using (id = auth.uid() or public.has_parent_access(id) or public.is_admin());

create policy "students_update_own_or_admin"
  on public.students for update
  using ((id = auth.uid() and public.is_active_user()) or public.is_admin())
  with check ((id = auth.uid() and public.is_active_user()) or public.is_admin());

create policy "parents_select_own_student_admin"
  on public.parents for select
  using (
    id = auth.uid()
    or public.is_admin()
    or exists (
      select 1 from public.parent_student_links l
      where l.parent_id = parents.id
        and l.student_id = auth.uid()
        and l.status in ('pending', 'active')
    )
  );

create policy "parents_update_own_or_admin"
  on public.parents for update
  using ((id = auth.uid() and public.is_active_user()) or public.is_admin())
  with check ((id = auth.uid() and public.is_active_user()) or public.is_admin());

-- -----------------------------------------------------------------------------
-- SUBJECTS (readable by all authenticated; writable only by admin)
-- -----------------------------------------------------------------------------
create policy "subjects_select_authenticated"
  on public.subjects for select
  using (auth.uid() is not null);

create policy "subjects_admin_write"
  on public.subjects for all
  using (public.is_admin())
  with check (public.is_admin());

-- -----------------------------------------------------------------------------
-- MASTER STUDY PLANS, VERSIONS, DAYS, TEMPLATES
-- -----------------------------------------------------------------------------
create policy "study_plans_select_published_or_admin"
  on public.study_plans for select
  using (status = 'published' or public.is_admin());

create policy "study_plans_admin_write"
  on public.study_plans for all
  using (public.is_admin())
  with check (public.is_admin());

create policy "plan_versions_admin_read_write"
  on public.plan_versions for all
  using (public.is_admin())
  with check (public.is_admin());

create policy "plan_days_select_published_or_admin"
  on public.plan_days for select
  using (
    public.is_admin()
    or exists (
      select 1 from public.study_plans sp
      where sp.id = plan_days.plan_id
        and sp.status = 'published'
    )
  );

create policy "plan_days_admin_write"
  on public.plan_days for all
  using (public.is_admin())
  with check (public.is_admin());

create policy "task_templates_select_published_or_admin"
  on public.task_templates for select
  using (
    public.is_admin()
    or exists (
      select 1 from public.study_plans sp
      where sp.id = task_templates.plan_id
        and sp.status = 'published'
    )
  );

create policy "task_templates_admin_write"
  on public.task_templates for all
  using (public.is_admin())
  with check (public.is_admin());

-- -----------------------------------------------------------------------------
-- STUDENT PLAN ASSIGNMENTS & DAYS
-- -----------------------------------------------------------------------------
create policy "assignments_select_own_parent_admin"
  on public.student_plan_assignments for select
  using (student_id = auth.uid() or public.has_parent_access(student_id) or public.is_admin());

create policy "assignments_update_own_or_admin"
  on public.student_plan_assignments for update
  using ((student_id = auth.uid() and public.is_active_user()) or public.is_admin())
  with check ((student_id = auth.uid() and public.is_active_user()) or public.is_admin());

create policy "assignments_admin_insert_delete"
  on public.student_plan_assignments for delete
  using (public.is_admin());

create policy "student_days_select_own_parent_admin"
  on public.student_plan_days for select
  using (student_id = auth.uid() or public.has_parent_access(student_id) or public.is_admin());

create policy "student_days_student_write"
  on public.student_plan_days for all
  using ((student_id = auth.uid() and public.is_active_user()) or public.is_admin())
  with check ((student_id = auth.uid() and public.is_active_user()) or public.is_admin());

-- -----------------------------------------------------------------------------
-- TASKS (strict student ownership; read-only for linked parents)
-- -----------------------------------------------------------------------------
create policy "tasks_select_own_parent_admin"
  on public.tasks for select
  using (student_id = auth.uid() or public.has_parent_access(student_id) or public.is_admin());

create policy "tasks_student_insert"
  on public.tasks for insert
  with check ((student_id = auth.uid() and public.is_active_user()) or public.is_admin());

create policy "tasks_student_update"
  on public.tasks for update
  using ((student_id = auth.uid() and public.is_active_user()) or public.is_admin())
  with check ((student_id = auth.uid() and public.is_active_user()) or public.is_admin());

create policy "tasks_student_delete"
  on public.tasks for delete
  using ((student_id = auth.uid() and public.is_active_user()) or public.is_admin());

-- -----------------------------------------------------------------------------
-- TASK COMPLETIONS & TASK HISTORY
-- -----------------------------------------------------------------------------
create policy "task_completions_select_own_parent_admin"
  on public.task_completions for select
  using (student_id = auth.uid() or public.has_parent_access(student_id) or public.is_admin());

create policy "task_completions_student_insert"
  on public.task_completions for insert
  with check ((student_id = auth.uid() and public.is_active_user()) or public.is_admin());

create policy "task_completions_student_update"
  on public.task_completions for update
  using ((student_id = auth.uid() and public.is_active_user()) or public.is_admin())
  with check ((student_id = auth.uid() and public.is_active_user()) or public.is_admin());

create policy "task_history_select_own_parent_admin"
  on public.task_history for select
  using (student_id = auth.uid() or public.has_parent_access(student_id) or public.is_admin());

create policy "task_history_student_insert"
  on public.task_history for insert
  with check ((student_id = auth.uid() and public.is_active_user()) or public.is_admin());

-- -----------------------------------------------------------------------------
-- ROLLOVER OPERATIONS
-- -----------------------------------------------------------------------------
create policy "rollover_select_own_parent_admin"
  on public.rollover_operations for select
  using (student_id = auth.uid() or public.has_parent_access(student_id) or public.is_admin());

-- Mutations go exclusively through rollover_student_day / undo_rollover_operation RPCs

-- -----------------------------------------------------------------------------
-- PARENT INVITATIONS & LINKS
-- -----------------------------------------------------------------------------
create policy "invitations_select_own_student_or_admin"
  on public.parent_invitations for select
  using (student_id = auth.uid() or public.is_admin());

create policy "invitations_student_update_revoke"
  on public.parent_invitations for update
  using (student_id = auth.uid() or public.is_admin())
  with check (student_id = auth.uid() or public.is_admin());

create policy "links_select_involved_or_admin"
  on public.parent_student_links for select
  using (parent_id = auth.uid() or student_id = auth.uid() or public.is_admin());

create policy "links_update_involved_or_admin"
  on public.parent_student_links for update
  using (student_id = auth.uid() or parent_id = auth.uid() or public.is_admin())
  with check (student_id = auth.uid() or parent_id = auth.uid() or public.is_admin());

-- -----------------------------------------------------------------------------
-- ENCOURAGEMENT MESSAGES
-- -----------------------------------------------------------------------------
create policy "encouragement_select_involved_or_admin"
  on public.encouragement_messages for select
  using (student_id = auth.uid() or parent_id = auth.uid() or public.is_admin());

create policy "encouragement_parent_insert"
  on public.encouragement_messages for insert
  with check (parent_id = auth.uid() and public.has_parent_access(student_id));

create policy "encouragement_student_mark_read"
  on public.encouragement_messages for update
  using (student_id = auth.uid())
  with check (student_id = auth.uid());

-- -----------------------------------------------------------------------------
-- NOTES (private to owner unless explicitly shared with linked parents)
-- -----------------------------------------------------------------------------
create policy "notes_select_own_or_shared_parent_or_admin"
  on public.notes for select
  using (
    owner_id = auth.uid()
    or public.is_admin()
    or (is_shared_with_parents = true and public.has_parent_access(owner_id))
  );

create policy "notes_owner_write"
  on public.notes for all
  using ((owner_id = auth.uid() and public.is_active_user()) or public.is_admin())
  with check ((owner_id = auth.uid() and public.is_active_user()) or public.is_admin());

-- -----------------------------------------------------------------------------
-- NOTIFICATIONS & PREFERENCES
-- -----------------------------------------------------------------------------
create policy "notifications_select_own_or_admin"
  on public.notifications for select
  using (user_id = auth.uid() or public.is_admin());

create policy "notifications_update_own"
  on public.notifications for update
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

create policy "notifications_admin_insert"
  on public.notifications for insert
  with check (public.is_admin());

create policy "notif_prefs_own"
  on public.notification_preferences for all
  using (user_id = auth.uid() or public.is_admin())
  with check (user_id = auth.uid() or public.is_admin());

-- -----------------------------------------------------------------------------
-- ACTIVITY LOGS
-- -----------------------------------------------------------------------------
create policy "activity_logs_select_own_parent_admin"
  on public.activity_logs for select
  using (
    actor_id = auth.uid()
    or subject_student_id = auth.uid()
    or (subject_student_id is not null and public.has_parent_access(subject_student_id))
    or public.is_admin()
  );

create policy "activity_logs_insert_authenticated"
  on public.activity_logs for insert
  with check (actor_id = auth.uid() or public.is_admin());
