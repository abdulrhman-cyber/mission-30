-- =============================================================================
-- MISSION 30 - 0001_initial_schema.sql
-- Normalized PostgreSQL schema for Supabase
-- =============================================================================

create extension if not exists "pgcrypto";

-- -----------------------------------------------------------------------------
-- ENUMS
-- -----------------------------------------------------------------------------
do $$ begin
  create type public.user_role as enum ('super_admin', 'student', 'parent');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.account_status as enum ('active', 'suspended');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.plan_status as enum ('draft', 'published', 'archived');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.task_priority as enum ('low', 'medium', 'high', 'critical');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.task_status as enum ('pending', 'in_progress', 'completed', 'skipped', 'archived');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.task_kind as enum ('study', 'major_mission', 'rest_day', 'personal', 'subtask', 'merged');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.link_status as enum ('pending', 'active', 'revoked', 'rejected');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.notification_type as enum (
    'task_completed',
    'parent_message',
    'plan_published',
    'parent_request',
    'parent_approved',
    'admin_announcement',
    'day_rollover'
  );
exception when duplicate_object then null; end $$;

-- -----------------------------------------------------------------------------
-- UPDATED_AT TRIGGER HELPER
-- -----------------------------------------------------------------------------
create or replace function public.handle_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

-- -----------------------------------------------------------------------------
-- 1. PROFILES (extends auth.users)
-- -----------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  full_name text not null,
  avatar_url text,
  role public.user_role not null,
  status public.account_status not null default 'active',
  locale text not null default 'ar' check (locale in ('ar', 'en')),
  theme text not null default 'light' check (theme in ('light', 'dark', 'system')),
  privacy_share_notes boolean not null default false,
  onboarded_at timestamptz not null default timezone('utc', now()),
  last_active_at timestamptz not null default timezone('utc', now()),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_profiles_role on public.profiles(role);
create index if not exists idx_profiles_status on public.profiles(status);

create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.handle_updated_at();

-- -----------------------------------------------------------------------------
-- 2. STUDENTS & PARENTS
-- -----------------------------------------------------------------------------
create table if not exists public.students (
  id uuid primary key references public.profiles(id) on delete cascade,
  grade_level text,
  target_exam_name text,
  daily_study_goal_minutes integer not null default 180 check (daily_study_goal_minutes between 15 and 960),
  streak_days integer not null default 0 check (streak_days >= 0),
  longest_streak_days integer not null default 0 check (longest_streak_days >= 0),
  last_study_date date,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create trigger trg_students_updated_at
  before update on public.students
  for each row execute function public.handle_updated_at();

create table if not exists public.parents (
  id uuid primary key references public.profiles(id) on delete cascade,
  relationship_label text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create trigger trg_parents_updated_at
  before update on public.parents
  for each row execute function public.handle_updated_at();

-- -----------------------------------------------------------------------------
-- 3. SUBJECTS (with original color coding)
-- -----------------------------------------------------------------------------
create table if not exists public.subjects (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name_ar text not null,
  name_en text not null,
  color_hex text not null check (color_hex ~ '^#[0-9A-Fa-f]{6}$'),
  badge_bg_hex text not null check (badge_bg_hex ~ '^#[0-9A-Fa-f]{6}$'),
  icon_name text not null default 'book-open',
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create trigger trg_subjects_updated_at
  before update on public.subjects
  for each row execute function public.handle_updated_at();

-- -----------------------------------------------------------------------------
-- 4. MASTER STUDY PLANS, VERSIONS, DAYS, TASK TEMPLATES
-- -----------------------------------------------------------------------------
create table if not exists public.study_plans (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title_ar text not null,
  title_en text not null,
  description_ar text,
  description_en text,
  status public.plan_status not null default 'draft',
  total_days integer not null default 30 check (total_days between 1 and 365),
  is_master boolean not null default true,
  source_plan_id uuid references public.study_plans(id) on delete set null,
  current_version_number integer not null default 1 check (current_version_number >= 1),
  created_by uuid references public.profiles(id) on delete set null,
  published_at timestamptz,
  archived_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_study_plans_status on public.study_plans(status);

create trigger trg_study_plans_updated_at
  before update on public.study_plans
  for each row execute function public.handle_updated_at();

create table if not exists public.plan_versions (
  id uuid primary key default gen_random_uuid(),
  plan_id uuid not null references public.study_plans(id) on delete cascade,
  version_number integer not null check (version_number >= 1),
  changelog text,
  snapshot_json jsonb,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default timezone('utc', now()),
  unique (plan_id, version_number)
);

create table if not exists public.plan_days (
  id uuid primary key default gen_random_uuid(),
  plan_id uuid not null references public.study_plans(id) on delete cascade,
  day_number integer not null check (day_number >= 1),
  title_ar text not null,
  title_en text not null,
  is_rest_day boolean not null default false,
  is_major_day boolean not null default false,
  sort_order integer not null default 0,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (plan_id, day_number)
);

create index if not exists idx_plan_days_plan on public.plan_days(plan_id, day_number);

create trigger trg_plan_days_updated_at
  before update on public.plan_days
  for each row execute function public.handle_updated_at();

create table if not exists public.task_templates (
  id uuid primary key default gen_random_uuid(),
  plan_id uuid not null references public.study_plans(id) on delete cascade,
  plan_day_id uuid not null references public.plan_days(id) on delete cascade,
  subject_id uuid references public.subjects(id) on delete set null,
  title_ar text not null,
  title_en text,
  description text,
  kind public.task_kind not null default 'study',
  priority public.task_priority not null default 'medium',
  estimated_minutes integer not null default 60 check (estimated_minutes between 0 and 600),
  position integer not null default 0,
  needs_admin_verification boolean not null default false,
  verification_note text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_task_templates_day on public.task_templates(plan_day_id, position);
create index if not exists idx_task_templates_plan on public.task_templates(plan_id);
create index if not exists idx_task_templates_subject on public.task_templates(subject_id);

create trigger trg_task_templates_updated_at
  before update on public.task_templates
  for each row execute function public.handle_updated_at();

-- -----------------------------------------------------------------------------
-- 5. STUDENT PLAN ASSIGNMENTS & INDEPENDENT STUDENT PLAN DAYS
-- -----------------------------------------------------------------------------
create table if not exists public.student_plan_assignments (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students(id) on delete cascade,
  source_plan_id uuid references public.study_plans(id) on delete set null,
  source_version_number integer not null default 1,
  title_ar text not null,
  title_en text not null,
  start_date date not null default current_date,
  current_day_number integer not null default 1 check (current_day_number >= 1),
  total_days integer not null default 30 check (total_days >= 1),
  is_active boolean not null default true,
  completed_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_assignments_student on public.student_plan_assignments(student_id, is_active);

create trigger trg_assignments_updated_at
  before update on public.student_plan_assignments
  for each row execute function public.handle_updated_at();

create table if not exists public.student_plan_days (
  id uuid primary key default gen_random_uuid(),
  assignment_id uuid not null references public.student_plan_assignments(id) on delete cascade,
  student_id uuid not null references public.students(id) on delete cascade,
  day_number integer not null check (day_number >= 1),
  title_ar text not null,
  title_en text not null,
  is_rest_day boolean not null default false,
  is_major_day boolean not null default false,
  is_completed boolean not null default false,
  completed_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (assignment_id, day_number)
);

create index if not exists idx_student_plan_days_assignment on public.student_plan_days(assignment_id, day_number);
create index if not exists idx_student_plan_days_student on public.student_plan_days(student_id);

create trigger trg_student_plan_days_updated_at
  before update on public.student_plan_days
  for each row execute function public.handle_updated_at();

-- -----------------------------------------------------------------------------
-- 6. STUDENT TASKS (independent copy + personal tasks + split/merge links)
-- -----------------------------------------------------------------------------
create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  assignment_id uuid not null references public.student_plan_assignments(id) on delete cascade,
  student_id uuid not null references public.students(id) on delete cascade,
  day_id uuid not null references public.student_plan_days(id) on delete cascade,
  day_number integer not null check (day_number >= 1),
  source_template_id uuid references public.task_templates(id) on delete set null,
  subject_id uuid references public.subjects(id) on delete set null,
  parent_task_id uuid references public.tasks(id) on delete set null,
  merged_from_ids uuid[] not null default '{}',
  title text not null check (char_length(trim(title)) > 0),
  description text,
  personal_notes text,
  kind public.task_kind not null default 'study',
  priority public.task_priority not null default 'medium',
  status public.task_status not null default 'pending',
  estimated_minutes integer not null default 60 check (estimated_minutes between 0 and 600),
  position integer not null default 0,
  is_personal boolean not null default false,
  was_rolled_over boolean not null default false,
  rollover_count integer not null default 0 check (rollover_count >= 0),
  original_day_number integer,
  needs_admin_verification boolean not null default false,
  completed_at timestamptz,
  deleted_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_tasks_assignment_day on public.tasks(assignment_id, day_number, position) where deleted_at is null;
create index if not exists idx_tasks_student_status on public.tasks(student_id, status) where deleted_at is null;
create index if not exists idx_tasks_subject on public.tasks(subject_id) where deleted_at is null;
create index if not exists idx_tasks_parent on public.tasks(parent_task_id);

create trigger trg_tasks_updated_at
  before update on public.tasks
  for each row execute function public.handle_updated_at();

-- -----------------------------------------------------------------------------
-- 7. TASK COMPLETIONS & TASK HISTORY
-- -----------------------------------------------------------------------------
create table if not exists public.task_completions (
  id uuid primary key default gen_random_uuid(),
  task_id uuid not null references public.tasks(id) on delete cascade,
  student_id uuid not null references public.students(id) on delete cascade,
  subject_id uuid references public.subjects(id) on delete set null,
  day_number integer not null,
  completed_at timestamptz not null default timezone('utc', now()),
  uncompleted_at timestamptz,
  duration_minutes integer,
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_task_completions_student on public.task_completions(student_id, completed_at desc);
create index if not exists idx_task_completions_task on public.task_completions(task_id);

create table if not exists public.task_history (
  id uuid primary key default gen_random_uuid(),
  task_id uuid references public.tasks(id) on delete set null,
  student_id uuid not null references public.students(id) on delete cascade,
  assignment_id uuid references public.student_plan_assignments(id) on delete cascade,
  actor_id uuid references public.profiles(id) on delete set null,
  action text not null,
  from_day integer,
  to_day integer,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_task_history_student on public.task_history(student_id, created_at desc);
create index if not exists idx_task_history_assignment on public.task_history(assignment_id, created_at desc);

-- -----------------------------------------------------------------------------
-- 8. ROLLOVER OPERATIONS (transactional + undo snapshot + idempotency key)
-- -----------------------------------------------------------------------------
create table if not exists public.rollover_operations (
  id uuid primary key default gen_random_uuid(),
  assignment_id uuid not null references public.student_plan_assignments(id) on delete cascade,
  student_id uuid not null references public.students(id) on delete cascade,
  from_day_number integer not null,
  to_day_number integer not null,
  moved_task_count integer not null default 0,
  moved_task_ids uuid[] not null default '{}',
  new_day_number integer not null,
  idempotency_key text not null,
  snapshot_json jsonb not null,
  undone_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  unique (assignment_id, idempotency_key)
);

create index if not exists idx_rollover_assignment on public.rollover_operations(assignment_id, created_at desc);

-- -----------------------------------------------------------------------------
-- 9. PARENT INVITATIONS, LINKS, & ENCOURAGEMENT MESSAGES
-- -----------------------------------------------------------------------------
create table if not exists public.parent_invitations (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students(id) on delete cascade,
  code_hash text not null unique,
  code_preview text not null,
  expires_at timestamptz not null,
  used_at timestamptz,
  used_by_parent_id uuid references public.parents(id) on delete set null,
  revoked_at timestamptz,
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_parent_invitations_student on public.parent_invitations(student_id, created_at desc);

create table if not exists public.parent_student_links (
  id uuid primary key default gen_random_uuid(),
  parent_id uuid not null references public.parents(id) on delete cascade,
  student_id uuid not null references public.students(id) on delete cascade,
  invitation_id uuid references public.parent_invitations(id) on delete set null,
  status public.link_status not null default 'pending',
  can_view_notes boolean not null default false,
  approved_at timestamptz,
  revoked_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (parent_id, student_id)
);

create index if not exists idx_links_parent on public.parent_student_links(parent_id, status);
create index if not exists idx_links_student on public.parent_student_links(student_id, status);

create trigger trg_parent_student_links_updated_at
  before update on public.parent_student_links
  for each row execute function public.handle_updated_at();

create table if not exists public.encouragement_messages (
  id uuid primary key default gen_random_uuid(),
  parent_id uuid not null references public.parents(id) on delete cascade,
  student_id uuid not null references public.students(id) on delete cascade,
  message text not null check (char_length(trim(message)) between 1 and 500),
  read_at timestamptz,
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_encouragement_student on public.encouragement_messages(student_id, created_at desc);

-- -----------------------------------------------------------------------------
-- 10. NOTES
-- -----------------------------------------------------------------------------
create table if not exists public.notes (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  subject_id uuid references public.subjects(id) on delete set null,
  task_id uuid references public.tasks(id) on delete set null,
  title text not null check (char_length(trim(title)) > 0),
  content text not null default '',
  is_shared_with_parents boolean not null default false,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_notes_owner on public.notes(owner_id, updated_at desc);
create index if not exists idx_notes_subject on public.notes(subject_id);
create index if not exists idx_notes_task on public.notes(task_id);

create trigger trg_notes_updated_at
  before update on public.notes
  for each row execute function public.handle_updated_at();

-- -----------------------------------------------------------------------------
-- 11. NOTIFICATIONS & PREFERENCES
-- -----------------------------------------------------------------------------
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  type public.notification_type not null,
  title text not null,
  body text not null,
  href text,
  metadata jsonb not null default '{}'::jsonb,
  read_at timestamptz,
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_notifications_user on public.notifications(user_id, created_at desc);
create index if not exists idx_notifications_unread on public.notifications(user_id) where read_at is null;

create table if not exists public.notification_preferences (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  task_completed boolean not null default false,
  parent_messages boolean not null default true,
  plan_updates boolean not null default true,
  connection_requests boolean not null default true,
  admin_announcements boolean not null default true,
  updated_at timestamptz not null default timezone('utc', now())
);

create trigger trg_notification_prefs_updated_at
  before update on public.notification_preferences
  for each row execute function public.handle_updated_at();

-- -----------------------------------------------------------------------------
-- 12. ACTIVITY LOGS
-- -----------------------------------------------------------------------------
create table if not exists public.activity_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles(id) on delete set null,
  subject_student_id uuid references public.students(id) on delete cascade,
  entity_type text not null,
  entity_id uuid,
  action text not null,
  summary text not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_activity_logs_created on public.activity_logs(created_at desc);
create index if not exists idx_activity_logs_student on public.activity_logs(subject_student_id, created_at desc);
create index if not exists idx_activity_logs_actor on public.activity_logs(actor_id, created_at desc);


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


-- =============================================================================
-- MISSION 30 - 0003_functions_and_rollover.sql
-- Secure transactional RPC functions
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. COMPLETE ONBOARDING (never allows super_admin self-assignment)
-- -----------------------------------------------------------------------------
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

-- -----------------------------------------------------------------------------
-- 2. CLONE MASTER PLAN FOR STUDENT (independent copy)
-- -----------------------------------------------------------------------------
create or replace function public.clone_master_plan_for_student(
  p_plan_id uuid,
  p_start_date date default current_date
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_plan public.study_plans;
  v_assignment_id uuid;
  v_day record;
  v_new_day_id uuid;
begin
  if v_uid is null then
    raise exception 'Authentication required';
  end if;

  if not exists (
    select 1 from public.profiles
    where id = v_uid and role = 'student' and status = 'active'
  ) then
    raise exception 'Only active students can start a study plan';
  end if;

  select * into v_plan
  from public.study_plans
  where id = p_plan_id and status = 'published';

  if not found then
    raise exception 'Published study plan not found';
  end if;

  -- Deactivate any previous active plan assignment (preserves history)
  update public.student_plan_assignments
  set is_active = false
  where student_id = v_uid and is_active = true;

  insert into public.student_plan_assignments (
    student_id,
    source_plan_id,
    source_version_number,
    title_ar,
    title_en,
    start_date,
    current_day_number,
    total_days,
    is_active
  )
  values (
    v_uid,
    v_plan.id,
    v_plan.current_version_number,
    v_plan.title_ar,
    v_plan.title_en,
    coalesce(p_start_date, current_date),
    1,
    v_plan.total_days,
    true
  )
  returning id into v_assignment_id;

  for v_day in
    select * from public.plan_days
    where plan_id = v_plan.id
    order by day_number asc
  loop
    insert into public.student_plan_days (
      assignment_id,
      student_id,
      day_number,
      title_ar,
      title_en,
      is_rest_day,
      is_major_day
    )
    values (
      v_assignment_id,
      v_uid,
      v_day.day_number,
      v_day.title_ar,
      v_day.title_en,
      v_day.is_rest_day,
      v_day.is_major_day
    )
    returning id into v_new_day_id;

    insert into public.tasks (
      assignment_id,
      student_id,
      day_id,
      day_number,
      source_template_id,
      subject_id,
      title,
      description,
      kind,
      priority,
      status,
      estimated_minutes,
      position,
      is_personal,
      original_day_number,
      needs_admin_verification
    )
    select
      v_assignment_id,
      v_uid,
      v_new_day_id,
      v_day.day_number,
      tt.id,
      tt.subject_id,
      tt.title_ar,
      tt.description,
      tt.kind,
      tt.priority,
      'pending',
      tt.estimated_minutes,
      tt.position,
      false,
      v_day.day_number,
      tt.needs_admin_verification
    from public.task_templates tt
    where tt.plan_day_id = v_day.id
    order by tt.position asc;
  end loop;

  insert into public.activity_logs (
    actor_id, subject_student_id, entity_type, entity_id, action, summary, metadata
  )
  values (
    v_uid, v_uid, 'student_plan_assignment', v_assignment_id, 'plan_started',
    'Started study plan: ' || v_plan.title_en,
    jsonb_build_object('plan_id', v_plan.id, 'start_date', coalesce(p_start_date, current_date))
  );

  return v_assignment_id;
end;
$$;

-- -----------------------------------------------------------------------------
-- 3. SMART TRANSACTIONAL DAY ROLLOVER
-- Moves unfinished tasks from current day to next day, shifts next day's
-- existing tasks after them, appends a new day at the end, records a full
-- snapshot for Undo, and enforces idempotency.
-- -----------------------------------------------------------------------------
create or replace function public.rollover_student_day(
  p_assignment_id uuid,
  p_idempotency_key text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_assignment public.student_plan_assignments;
  v_existing public.rollover_operations;
  v_current_day integer;
  v_next_day integer;
  v_new_last_day integer;
  v_next_day_id uuid;
  v_new_last_day_id uuid;
  v_moved_ids uuid[] := '{}';
  v_moved_count integer := 0;
  v_snapshot jsonb;
  v_op_id uuid;
begin
  if v_uid is null then
    raise exception 'Authentication required';
  end if;

  if p_idempotency_key is null or char_length(trim(p_idempotency_key)) < 6 then
    raise exception 'Valid idempotency key is required';
  end if;

  -- Check idempotency first
  select * into v_existing
  from public.rollover_operations
  where assignment_id = p_assignment_id and idempotency_key = p_idempotency_key;

  if found then
    return jsonb_build_object(
      'operation_id', v_existing.id,
      'from_day', v_existing.from_day_number,
      'to_day', v_existing.to_day_number,
      'moved_count', v_existing.moved_task_count,
      'new_day_number', v_existing.new_day_number,
      'idempotent_replay', true
    );
  end if;

  -- Lock assignment row to prevent concurrent rollovers
  select * into v_assignment
  from public.student_plan_assignments
  where id = p_assignment_id
    and student_id = v_uid
    and is_active = true
  for update;

  if not found then
    raise exception 'Active plan assignment not found';
  end if;

  v_current_day := v_assignment.current_day_number;
  v_next_day := v_current_day + 1;
  v_new_last_day := v_assignment.total_days + 1;

  -- Capture snapshot of unfinished tasks on current day and all tasks on next day
  select jsonb_build_object(
    'previous_current_day', v_current_day,
    'previous_total_days', v_assignment.total_days,
    'tasks', coalesce((
      select jsonb_agg(
        jsonb_build_object(
          'id', t.id,
          'day_id', t.day_id,
          'day_number', t.day_number,
          'position', t.position,
          'was_rolled_over', t.was_rolled_over,
          'rollover_count', t.rollover_count
        )
      )
      from public.tasks t
      where t.assignment_id = p_assignment_id
        and t.deleted_at is null
        and t.day_number in (v_current_day, v_next_day)
        and (t.day_number = v_next_day or t.status <> 'completed')
    ), '[]'::jsonb)
  ) into v_snapshot;

  -- Ensure next day exists
  select id into v_next_day_id
  from public.student_plan_days
  where assignment_id = p_assignment_id and day_number = v_next_day;

  if v_next_day_id is null then
    insert into public.student_plan_days (
      assignment_id, student_id, day_number, title_ar, title_en
    )
    values (
      p_assignment_id, v_uid, v_next_day,
      'اليوم ' || v_next_day, 'Day ' || v_next_day
    )
    returning id into v_next_day_id;
  end if;

  -- Identify unfinished tasks on current day (keep completed tasks untouched!)
  select coalesce(array_agg(id order by position asc, created_at asc), '{}')
    into v_moved_ids
  from public.tasks
  where assignment_id = p_assignment_id
    and day_number = v_current_day
    and status not in ('completed', 'skipped', 'archived')
    and deleted_at is null;

  v_moved_count := coalesce(array_length(v_moved_ids, 1), 0);

  -- Mark current day completed if no unfinished tasks remain (or completed after rollover)
  update public.student_plan_days
  set is_completed = true, completed_at = timezone('utc', now())
  where assignment_id = p_assignment_id and day_number = v_current_day;

  -- Shift existing next-day tasks forward in position so rolled-over tasks appear first
  if v_moved_count > 0 then
    update public.tasks
    set position = position + v_moved_count
    where assignment_id = p_assignment_id
      and day_number = v_next_day
      and deleted_at is null;

    -- Move unfinished tasks into next day preserving their relative order
    with ordered_moved as (
      select id, (row_number() over (order by position asc, created_at asc) - 1)::integer as new_pos
      from public.tasks
      where id = any(v_moved_ids)
    )
    update public.tasks t
    set
      day_id = v_next_day_id,
      day_number = v_next_day,
      position = om.new_pos,
      was_rolled_over = true,
      rollover_count = t.rollover_count + 1
    from ordered_moved om
    where t.id = om.id;

    -- Log task history entries
    insert into public.task_history (
      task_id, student_id, assignment_id, actor_id, action, from_day, to_day, details
    )
    select
      u.task_id, v_uid, p_assignment_id, v_uid, 'rolled_over', v_current_day, v_next_day,
      jsonb_build_object('idempotency_key', p_idempotency_key)
    from unnest(v_moved_ids) as u(task_id);
  end if;

  -- Create a new day at the end of the plan only when tasks actually rolled over
  if v_moved_count > 0 then
    insert into public.student_plan_days (
      assignment_id, student_id, day_number, title_ar, title_en
    )
    values (
      p_assignment_id, v_uid, v_new_last_day,
      'اليوم ' || v_new_last_day || ' (مضاف)', 'Day ' || v_new_last_day || ' (Extended)'
    )
    returning id into v_new_last_day_id;

    update public.student_plan_assignments
    set
      current_day_number = v_next_day,
      total_days = v_new_last_day
    where id = p_assignment_id;
  else
    v_new_last_day := v_assignment.total_days;
    update public.student_plan_assignments
    set current_day_number = v_next_day
    where id = p_assignment_id;
  end if;

  insert into public.rollover_operations (
    assignment_id, student_id, from_day_number, to_day_number,
    moved_task_count, moved_task_ids, new_day_number, idempotency_key, snapshot_json
  )
  values (
    p_assignment_id, v_uid, v_current_day, v_next_day,
    v_moved_count, v_moved_ids, v_new_last_day, p_idempotency_key, v_snapshot
  )
  returning id into v_op_id;

  insert into public.activity_logs (
    actor_id, subject_student_id, entity_type, entity_id, action, summary, metadata
  )
  values (
    v_uid, v_uid, 'rollover_operation', v_op_id, 'day_rollover',
    'Advanced from Day ' || v_current_day || ' to Day ' || v_next_day || ' (' || v_moved_count || ' tasks rolled over)',
    jsonb_build_object('moved_count', v_moved_count, 'from_day', v_current_day, 'to_day', v_next_day)
  );

  return jsonb_build_object(
    'operation_id', v_op_id,
    'from_day', v_current_day,
    'to_day', v_next_day,
    'moved_count', v_moved_count,
    'new_day_number', v_new_last_day,
    'idempotent_replay', false
  );
end;
$$;

-- -----------------------------------------------------------------------------
-- 4. UNDO LAST ROLLOVER OPERATION
-- -----------------------------------------------------------------------------
create or replace function public.undo_rollover_operation(p_operation_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_op public.rollover_operations;
  v_prev_current_day integer;
  v_prev_total_days integer;
  v_task_item jsonb;
begin
  if v_uid is null then
    raise exception 'Authentication required';
  end if;

  select * into v_op
  from public.rollover_operations
  where id = p_operation_id and student_id = v_uid
  for update;

  if not found then
    raise exception 'Rollover operation not found';
  end if;

  if v_op.undone_at is not null then
    raise exception 'Rollover operation has already been undone';
  end if;

  v_prev_current_day := (v_op.snapshot_json ->> 'previous_current_day')::integer;
  v_prev_total_days := (v_op.snapshot_json ->> 'previous_total_days')::integer;

  -- Restore tasks from snapshot
  for v_task_item in select * from jsonb_array_elements(v_op.snapshot_json -> 'tasks')
  loop
    update public.tasks
    set
      day_id = (v_task_item ->> 'day_id')::uuid,
      day_number = (v_task_item ->> 'day_number')::integer,
      position = (v_task_item ->> 'position')::integer,
      was_rolled_over = (v_task_item ->> 'was_rolled_over')::boolean,
      rollover_count = (v_task_item ->> 'rollover_count')::integer
    where id = (v_task_item ->> 'id')::uuid
      and student_id = v_uid;
  end loop;

  -- Remove extended day if it was added and has no tasks
  if v_op.new_day_number > v_prev_total_days then
    delete from public.student_plan_days d
    where d.assignment_id = v_op.assignment_id
      and d.day_number = v_op.new_day_number
      and not exists (
        select 1 from public.tasks t where t.day_id = d.id and t.deleted_at is null
      );
  end if;

  -- Revert current day completion flag and assignment counters
  update public.student_plan_days
  set is_completed = false, completed_at = null
  where assignment_id = v_op.assignment_id and day_number = v_prev_current_day;

  update public.student_plan_assignments
  set
    current_day_number = v_prev_current_day,
    total_days = v_prev_total_days
  where id = v_op.assignment_id and student_id = v_uid;

  update public.rollover_operations
  set undone_at = timezone('utc', now())
  where id = v_op.id;

  insert into public.activity_logs (
    actor_id, subject_student_id, entity_type, entity_id, action, summary
  )
  values (
    v_uid, v_uid, 'rollover_operation', v_op.id, 'day_rollover_undone',
    'Undid rollover from Day ' || v_op.from_day_number || ' to Day ' || v_op.to_day_number
  );

  return jsonb_build_object(
    'undone', true,
    'restored_day', v_prev_current_day,
    'restored_total_days', v_prev_total_days
  );
end;
$$;

-- -----------------------------------------------------------------------------
-- 5. PARENT INVITATION CREATION, REDEMPTION & APPROVAL
-- -----------------------------------------------------------------------------
create or replace function public.create_parent_invitation(p_expires_hours integer default 48)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_raw_code text;
  v_hash text;
  v_expires_at timestamptz;
  v_id uuid;
begin
  if v_uid is null then
    raise exception 'Authentication required';
  end if;

  if not exists (select 1 from public.students where id = v_uid) then
    raise exception 'Only students can generate parent invitation codes';
  end if;

  v_raw_code := upper(substr(encode(gen_random_bytes(5), 'hex'), 1, 8));
  v_hash := encode(digest(v_raw_code, 'sha256'), 'hex');
  v_expires_at := timezone('utc', now()) + make_interval(hours => greatest(1, least(p_expires_hours, 168)));

  insert into public.parent_invitations (student_id, code_hash, code_preview, expires_at)
  values (v_uid, v_hash, substr(v_raw_code, 1, 2) || '••••' || substr(v_raw_code, 7, 2), v_expires_at)
  returning id into v_id;

  return jsonb_build_object(
    'invitation_id', v_id,
    'code', v_raw_code,
    'expires_at', v_expires_at
  );
end;
$$;

create or replace function public.redeem_parent_invitation(p_code text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_clean_code text := upper(regexp_replace(coalesce(p_code, ''), '[^A-Za-z0-9]', '', 'g'));
  v_hash text;
  v_inv public.parent_invitations;
  v_link_id uuid;
  v_parent_name text;
begin
  if v_uid is null then
    raise exception 'Authentication required';
  end if;

  if not exists (select 1 from public.parents where id = v_uid) then
    raise exception 'Only parent accounts can redeem invitation codes';
  end if;

  if char_length(v_clean_code) < 6 then
    raise exception 'Invalid invitation code format';
  end if;

  v_hash := encode(digest(v_clean_code, 'sha256'), 'hex');

  select * into v_inv
  from public.parent_invitations
  where code_hash = v_hash
  for update;

  if not found then
    raise exception 'Invitation code not found';
  end if;

  if v_inv.revoked_at is not null then
    raise exception 'Invitation code has been revoked';
  end if;

  if v_inv.used_at is not null then
    raise exception 'Invitation code has already been used';
  end if;

  if v_inv.expires_at < timezone('utc', now()) then
    raise exception 'Invitation code has expired';
  end if;

  update public.parent_invitations
  set used_at = timezone('utc', now()), used_by_parent_id = v_uid
  where id = v_inv.id;

  insert into public.parent_student_links (parent_id, student_id, invitation_id, status)
  values (v_uid, v_inv.student_id, v_inv.id, 'pending')
  on conflict (parent_id, student_id)
  do update set
    invitation_id = v_inv.id,
    status = 'pending',
    revoked_at = null,
    updated_at = timezone('utc', now())
  returning id into v_link_id;

  select full_name into v_parent_name from public.profiles where id = v_uid;

  insert into public.notifications (user_id, type, title, body, href)
  values (
    v_inv.student_id,
    'parent_request',
    'طلب ربط حساب ولي أمر',
    coalesce(v_parent_name, 'ولي أمر') || ' يطلب متابعة تقدمك الدراسي.',
    '/student/settings'
  );

  return jsonb_build_object(
    'link_id', v_link_id,
    'status', 'pending'
  );
end;
$$;

create or replace function public.respond_to_parent_link(
  p_link_id uuid,
  p_approve boolean
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_link public.parent_student_links;
  v_student_name text;
begin
  if v_uid is null then
    raise exception 'Authentication required';
  end if;

  select * into v_link
  from public.parent_student_links
  where id = p_link_id and student_id = v_uid
  for update;

  if not found then
    raise exception 'Connection request not found';
  end if;

  update public.parent_student_links
  set
    status = case when p_approve then 'active'::public.link_status else 'rejected'::public.link_status end,
    approved_at = case when p_approve then timezone('utc', now()) else null end,
    revoked_at = case when p_approve then null else timezone('utc', now()) end
  where id = v_link.id;

  select full_name into v_student_name from public.profiles where id = v_uid;

  if p_approve then
    insert into public.notifications (user_id, type, title, body, href)
    values (
      v_link.parent_id,
      'parent_approved',
      'تمت الموافقة على الربط',
      'وافق ' || coalesce(v_student_name, 'الطالب') || ' على ربط حسابك.',
      '/parent'
    );
  end if;

  return jsonb_build_object(
    'link_id', v_link.id,
    'status', case when p_approve then 'active' else 'rejected' end
  );
end;
$$;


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


-- =============================================================================
-- MISSION 30 - seed.sql
-- Idempotent seed for core subjects and the exact 32-mission master study plan
-- Source of truth: user-provided 32-Mission schedule (no fixed calendar dates)
-- =============================================================================

-- 1. SUBJECTS (Color Legend from specification)
insert into public.subjects (slug, name_ar, name_en, color_hex, badge_bg_hex, icon_name, sort_order)
values
  ('arabic',         'اللغة العربية',                       'Arabic',                   '#22A06B', '#E8F7F0', 'book-open',    1),
  ('english',        'اللغة الإنجليزية',                    'English',                  '#2563EB', '#EAF1FE', 'languages',    2),
  ('history',        'التاريخ',                             'History',                  '#EA580C', '#FFF0E6', 'landmark',     3),
  ('specialization', 'البرمجة والذكاء الاصطناعي (التخصص)',  'Programming & AI',         '#7C3AED', '#F2ECFE', 'cpu',          4),
  ('review',         'مراجعة عامة',                         'General Review',           '#D99B00', '#FFF8E1', 'star',         5)
on conflict (slug) do update set
  name_ar = excluded.name_ar,
  name_en = excluded.name_en,
  color_hex = excluded.color_hex,
  badge_bg_hex = excluded.badge_bg_hex,
  icon_name = excluded.icon_name,
  sort_order = excluded.sort_order;

-- 2. MASTER STUDY PLAN (32 relative Missions)
do $$
declare
  v_plan_id uuid;
  v_ar uuid;
  v_en uuid;
  v_hi uuid;
  v_sp uuid;
  v_rv uuid;
  v_day_id uuid;
begin
  select id into v_ar from public.subjects where slug = 'arabic';
  select id into v_en from public.subjects where slug = 'english';
  select id into v_hi from public.subjects where slug = 'history';
  select id into v_sp from public.subjects where slug = 'specialization';
  select id into v_rv from public.subjects where slug = 'review';

  insert into public.study_plans (
    slug, title_ar, title_en, description_ar, description_en, status, total_days, is_master, published_at
  )
  values (
    'mission-30-master-v1',
    'خطة المراجعة الشاملة — 32 مهمة',
    'Complete Revision Master Plan — 32 Missions',
    'الخطة الأصلية الكاملة للمراجعة مقسمة إلى 32 مهمة مرنة بدون تواريخ ثابتة، تشمل العربية والإنجليزية والتاريخ والبرمجة والذكاء الاصطناعي وأيام الراحة والمراجعات الكبرى.',
    'The official 32-mission flexible revision plan without fixed calendar dates, covering Arabic, English, History, Programming & AI, rest days, and major reviews.',
    'published',
    32,
    true,
    timezone('utc', now())
  )
  on conflict (slug) do update set
    title_ar = excluded.title_ar,
    title_en = excluded.title_en,
    total_days = excluded.total_days,
    status = 'published'
  returning id into v_plan_id;

  -- Clear only template rows for this slug when re-seeding safely
  delete from public.plan_days where plan_id = v_plan_id;

  -- Helper block inserts all 32 Missions in exact order
  -- Mission 1
  insert into public.plan_days (plan_id, day_number, title_ar, title_en, sort_order)
  values (v_plan_id, 1, 'Mission 1', 'Mission 1', 1) returning id into v_day_id;
  insert into public.task_templates (plan_id, plan_day_id, subject_id, title_ar, kind, priority, estimated_minutes, position) values
    (v_plan_id, v_day_id, v_hi, 'بناء الدولة المصرية واستمرارها عبر التاريخ', 'study', 'high', 60, 0),
    (v_plan_id, v_day_id, v_en, 'Unit 1 – Lessons 1+2', 'study', 'medium', 60, 1);

  -- Mission 2
  insert into public.plan_days (plan_id, day_number, title_ar, title_en, sort_order)
  values (v_plan_id, 2, 'Mission 2', 'Mission 2', 2) returning id into v_day_id;
  insert into public.task_templates (plan_id, plan_day_id, subject_id, title_ar, kind, priority, estimated_minutes, position) values
    (v_plan_id, v_day_id, v_ar, 'النصوص (العلم بين القانون والضمير + الخلق جوهر الفضيلة)', 'study', 'high', 75, 0),
    (v_plan_id, v_day_id, v_sp, 'تطور تكنولوجيا المعلومات والتحول الاجتماعي', 'study', 'medium', 60, 1);

  -- Mission 3
  insert into public.plan_days (plan_id, day_number, title_ar, title_en, sort_order)
  values (v_plan_id, 3, 'Mission 3', 'Mission 3', 3) returning id into v_day_id;
  insert into public.task_templates (plan_id, plan_day_id, subject_id, title_ar, kind, priority, estimated_minutes, position) values
    (v_plan_id, v_day_id, v_hi, 'الدولة المصرية القديمة ومقاومة الاحتلال', 'study', 'high', 60, 0),
    (v_plan_id, v_day_id, v_en, 'Unit 1 – Lessons 3+4 + Writing', 'study', 'high', 90, 1);

  -- Mission 4
  insert into public.plan_days (plan_id, day_number, title_ar, title_en, sort_order)
  values (v_plan_id, 4, 'Mission 4', 'Mission 4', 4) returning id into v_day_id;
  insert into public.task_templates (plan_id, plan_day_id, subject_id, title_ar, kind, priority, estimated_minutes, position) values
    (v_plan_id, v_day_id, v_ar, 'الأسماء الخمسة + الممنوع من الصرف', 'study', 'high', 75, 0),
    (v_plan_id, v_day_id, v_sp, 'كيف يعمل الذكاء الاصطناعي؟', 'study', 'medium', 60, 1);

  -- Mission 5
  insert into public.plan_days (plan_id, day_number, title_ar, title_en, sort_order)
  values (v_plan_id, 5, 'Mission 5', 'Mission 5', 5) returning id into v_day_id;
  insert into public.task_templates (plan_id, plan_day_id, subject_id, title_ar, kind, priority, estimated_minutes, position) values
    (v_plan_id, v_day_id, v_en, 'Grammar Unit 1 كاملة', 'study', 'high', 75, 0),
    (v_plan_id, v_day_id, v_ar, 'القصة الفصل الأول والثاني', 'study', 'medium', 60, 1);

  -- Mission 6
  insert into public.plan_days (plan_id, day_number, title_ar, title_en, sort_order)
  values (v_plan_id, 6, 'Mission 6', 'Mission 6', 6) returning id into v_day_id;
  insert into public.task_templates (plan_id, plan_day_id, subject_id, title_ar, kind, priority, estimated_minutes, position) values
    (v_plan_id, v_day_id, v_hi, 'التحولات الكبرى في مصر (العصر الوسيط + العصر الحديث)', 'study', 'high', 75, 0),
    (v_plan_id, v_day_id, v_ar, 'الإملاء', 'study', 'medium', 45, 1);

  -- Mission 7
  insert into public.plan_days (plan_id, day_number, title_ar, title_en, sort_order)
  values (v_plan_id, 7, 'Mission 7', 'Mission 7', 7) returning id into v_day_id;
  insert into public.task_templates (plan_id, plan_day_id, subject_id, title_ar, kind, priority, estimated_minutes, position) values
    (v_plan_id, v_day_id, v_ar, 'النحو القديم (الجزء الأول)', 'study', 'high', 90, 0);

  -- Mission 8 (Rest Day)
  insert into public.plan_days (plan_id, day_number, title_ar, title_en, is_rest_day, sort_order)
  values (v_plan_id, 8, 'Mission 8 — يوم راحة', 'Mission 8 — Rest Day', true, 8) returning id into v_day_id;
  insert into public.task_templates (plan_id, plan_day_id, subject_id, title_ar, kind, priority, estimated_minutes, position) values
    (v_plan_id, v_day_id, null, '💪 يوم راحة', 'rest_day', 'low', 0, 0);

  -- Mission 9
  insert into public.plan_days (plan_id, day_number, title_ar, title_en, sort_order)
  values (v_plan_id, 9, 'Mission 9', 'Mission 9', 9) returning id into v_day_id;
  insert into public.task_templates (plan_id, plan_day_id, subject_id, title_ar, kind, priority, estimated_minutes, position) values
    (v_plan_id, v_day_id, v_ar, 'النصوص (العلم نور + التقنية وصناعة الرأي العام)', 'study', 'high', 75, 0);

  -- Mission 10
  insert into public.plan_days (plan_id, day_number, title_ar, title_en, sort_order)
  values (v_plan_id, 10, 'Mission 10', 'Mission 10', 10) returning id into v_day_id;
  insert into public.task_templates (plan_id, plan_day_id, subject_id, title_ar, kind, priority, estimated_minutes, position) values
    (v_plan_id, v_day_id, v_hi, 'سياسات الاحتلال بمصر + صمود الشعب المصري ومقاومة الاحتلال', 'study', 'high', 75, 0),
    (v_plan_id, v_day_id, v_en, 'Unit 2 – Lessons 1+2', 'study', 'medium', 60, 1);

  -- Mission 11
  insert into public.plan_days (plan_id, day_number, title_ar, title_en, sort_order)
  values (v_plan_id, 11, 'Mission 11', 'Mission 11', 11) returning id into v_day_id;
  insert into public.task_templates (plan_id, plan_day_id, subject_id, title_ar, kind, priority, estimated_minutes, position) values
    (v_plan_id, v_day_id, v_ar, 'النعت + البدل', 'study', 'high', 75, 0),
    (v_plan_id, v_day_id, v_sp, 'الذكاء الاصطناعي في الحياة اليومية والصناعة + القضايا الأخلاقية للذكاء الاصطناعي', 'study', 'high', 75, 1);

  -- Mission 12
  insert into public.plan_days (plan_id, day_number, title_ar, title_en, sort_order)
  values (v_plan_id, 12, 'Mission 12', 'Mission 12', 12) returning id into v_day_id;
  insert into public.task_templates (plan_id, plan_day_id, subject_id, title_ar, kind, priority, estimated_minutes, position) values
    (v_plan_id, v_day_id, v_en, 'Unit 2 – Lessons 3+4 + Writing', 'study', 'high', 90, 0),
    (v_plan_id, v_day_id, v_sp, 'تقنيات التشفير والمصادقة', 'study', 'medium', 60, 1);

  -- Mission 13
  insert into public.plan_days (plan_id, day_number, title_ar, title_en, sort_order)
  values (v_plan_id, 13, 'Mission 13', 'Mission 13', 13) returning id into v_day_id;
  insert into public.task_templates (plan_id, plan_day_id, subject_id, title_ar, kind, priority, estimated_minutes, position) values
    (v_plan_id, v_day_id, v_en, 'Grammar Unit 2 كاملة', 'study', 'high', 75, 0),
    (v_plan_id, v_day_id, v_ar, 'القصة الفصل الثالث والرابع', 'study', 'medium', 60, 1);

  -- Mission 14
  insert into public.plan_days (plan_id, day_number, title_ar, title_en, sort_order)
  values (v_plan_id, 14, 'Mission 14', 'Mission 14', 14) returning id into v_day_id;
  insert into public.task_templates (plan_id, plan_day_id, subject_id, title_ar, kind, priority, estimated_minutes, position) values
    (v_plan_id, v_day_id, v_ar, 'النحو القديم (الجزء الثاني) + العطف', 'study', 'high', 90, 0);

  -- Mission 15
  insert into public.plan_days (plan_id, day_number, title_ar, title_en, sort_order)
  values (v_plan_id, 15, 'Mission 15', 'Mission 15', 15) returning id into v_day_id;
  insert into public.task_templates (plan_id, plan_day_id, subject_id, title_ar, kind, priority, estimated_minutes, position) values
    (v_plan_id, v_day_id, v_hi, 'ثورة 23 يوليو 1952 + الهوية الوطنية في مواجهة الاستعمار الجديد', 'study', 'high', 75, 0),
    (v_plan_id, v_day_id, v_en, 'Unit 3 – Lessons 1+2', 'study', 'medium', 60, 1);

  -- Mission 16 (Rest Day)
  insert into public.plan_days (plan_id, day_number, title_ar, title_en, is_rest_day, sort_order)
  values (v_plan_id, 16, 'Mission 16 — يوم راحة', 'Mission 16 — Rest Day', true, 16) returning id into v_day_id;
  insert into public.task_templates (plan_id, plan_day_id, subject_id, title_ar, kind, priority, estimated_minutes, position) values
    (v_plan_id, v_day_id, null, '💪 يوم راحة', 'rest_day', 'low', 0, 0);

  -- Mission 17
  insert into public.plan_days (plan_id, day_number, title_ar, title_en, sort_order)
  values (v_plan_id, 17, 'Mission 17', 'Mission 17', 17) returning id into v_day_id;
  insert into public.task_templates (plan_id, plan_day_id, subject_id, title_ar, kind, priority, estimated_minutes, position) values
    (v_plan_id, v_day_id, v_ar, 'النصوص (بين الذوق والعقل + أثر الكلمة وحفظ اللسان)', 'study', 'high', 75, 0);

  -- Mission 18
  insert into public.plan_days (plan_id, day_number, title_ar, title_en, sort_order)
  values (v_plan_id, 18, 'Mission 18', 'Mission 18', 18) returning id into v_day_id;
  insert into public.task_templates (plan_id, plan_day_id, subject_id, title_ar, kind, priority, estimated_minutes, position) values
    (v_plan_id, v_day_id, v_en, 'Unit 3 – Lessons 3+4 + Writing', 'study', 'high', 90, 0),
    (v_plan_id, v_day_id, v_sp, 'تصميم أمن الشبكات + الاستجابة للحوادث وإدارة المخاطر', 'study', 'high', 75, 1);

  -- Mission 19
  insert into public.plan_days (plan_id, day_number, title_ar, title_en, sort_order)
  values (v_plan_id, 19, 'Mission 19', 'Mission 19', 19) returning id into v_day_id;
  insert into public.task_templates (plan_id, plan_day_id, subject_id, title_ar, kind, priority, estimated_minutes, position) values
    (v_plan_id, v_day_id, v_en, 'Grammar Unit 3 كاملة', 'study', 'high', 75, 0),
    (v_plan_id, v_day_id, v_sp, 'البنية العامة لتطبيقات الويب + طرق الاتصال في تطبيقات الويب', 'study', 'high', 75, 1);

  -- Mission 20
  insert into public.plan_days (plan_id, day_number, title_ar, title_en, sort_order)
  values (v_plan_id, 20, 'Mission 20', 'Mission 20', 20) returning id into v_day_id;
  insert into public.task_templates (plan_id, plan_day_id, subject_id, title_ar, kind, priority, estimated_minutes, position) values
    (v_plan_id, v_day_id, v_ar, 'البلاغة كاملة (المقرر وغير المقرر)', 'study', 'critical', 90, 0);

  -- Mission 21
  insert into public.plan_days (plan_id, day_number, title_ar, title_en, sort_order)
  values (v_plan_id, 21, 'Mission 21', 'Mission 21', 21) returning id into v_day_id;
  insert into public.task_templates (plan_id, plan_day_id, subject_id, title_ar, kind, priority, estimated_minutes, position) values
    (v_plan_id, v_day_id, v_hi, 'حركات التحرر الوطني ضد الاحتلال (الفرنسي والإيطالي والبريطاني والإسباني)', 'study', 'high', 75, 0),
    (v_plan_id, v_day_id, v_en, 'Unit 4 – Lessons 1+2', 'study', 'medium', 60, 1);

  -- Mission 22
  insert into public.plan_days (plan_id, day_number, title_ar, title_en, sort_order)
  values (v_plan_id, 22, 'Mission 22', 'Mission 22', 22) returning id into v_day_id;
  insert into public.task_templates (plan_id, plan_day_id, subject_id, title_ar, kind, priority, estimated_minutes, position) values
    (v_plan_id, v_day_id, v_ar, 'النصوص (حقوق الإنسان بين العالمية والخصوصية + الحرية الفكرية)', 'study', 'high', 75, 0),
    (v_plan_id, v_day_id, v_sp, 'أساسيات تكنولوجيا الواجهة الأمامية', 'study', 'medium', 60, 1);

  -- Mission 23
  insert into public.plan_days (plan_id, day_number, title_ar, title_en, sort_order)
  values (v_plan_id, 23, 'Mission 23', 'Mission 23', 23) returning id into v_day_id;
  insert into public.task_templates (plan_id, plan_day_id, subject_id, title_ar, kind, priority, estimated_minutes, position) values
    (v_plan_id, v_day_id, v_en, 'Unit 4 – Lessons 3+4 + Writing', 'study', 'high', 90, 0);

  -- Mission 24 (Rest Day)
  insert into public.plan_days (plan_id, day_number, title_ar, title_en, is_rest_day, sort_order)
  values (v_plan_id, 24, 'Mission 24 — يوم راحة', 'Mission 24 — Rest Day', true, 24) returning id into v_day_id;
  insert into public.task_templates (plan_id, plan_day_id, subject_id, title_ar, kind, priority, estimated_minutes, position) values
    (v_plan_id, v_day_id, null, '💪 يوم راحة', 'rest_day', 'low', 0, 0);

  -- Mission 25
  insert into public.plan_days (plan_id, day_number, title_ar, title_en, sort_order)
  values (v_plan_id, 25, 'Mission 25', 'Mission 25', 25) returning id into v_day_id;
  insert into public.task_templates (plan_id, plan_day_id, subject_id, title_ar, kind, priority, estimated_minutes, position) values
    (v_plan_id, v_day_id, v_hi, 'مرتكزات الدور المصري + دور مصر في دعم حركات التحرر الوطني', 'study', 'high', 75, 0),
    (v_plan_id, v_day_id, v_en, 'The Lost World – Chapters 1+2', 'study', 'medium', 60, 1);

  -- Mission 26
  insert into public.plan_days (plan_id, day_number, title_ar, title_en, sort_order)
  values (v_plan_id, 26, 'Mission 26', 'Mission 26', 26) returning id into v_day_id;
  insert into public.task_templates (plan_id, plan_day_id, subject_id, title_ar, kind, priority, estimated_minutes, position) values
    (v_plan_id, v_day_id, v_en, 'Grammar Unit 4 كاملة', 'study', 'high', 75, 0),
    (v_plan_id, v_day_id, v_sp, 'أنواع الوسائط وخصائصها + تصميم المعلومات وتجربة المستخدم', 'study', 'medium', 60, 1);

  -- Mission 27 (Major Mission — flagged for admin verification of exact subject)
  insert into public.plan_days (plan_id, day_number, title_ar, title_en, is_major_day, sort_order)
  values (v_plan_id, 27, 'Mission 27 — مهمة كبيرة', 'Mission 27 — Major Mission', true, 27) returning id into v_day_id;
  insert into public.task_templates (plan_id, plan_day_id, subject_id, title_ar, kind, priority, estimated_minutes, position, needs_admin_verification, verification_note) values
    (v_plan_id, v_day_id, v_rv, '⭐ مراجعة الوحدة الأولى كاملة (4 دروس + مراجعة)', 'major_mission', 'critical', 120, 0, true, 'Subject label not explicitly specified in source text — please verify subject assignment in Admin > Study Plans.');

  -- Mission 28
  insert into public.plan_days (plan_id, day_number, title_ar, title_en, sort_order)
  values (v_plan_id, 28, 'Mission 28', 'Mission 28', 28) returning id into v_day_id;
  insert into public.task_templates (plan_id, plan_day_id, subject_id, title_ar, kind, priority, estimated_minutes, position) values
    (v_plan_id, v_day_id, v_en, 'Unit 5 – Lessons 1+2', 'study', 'medium', 60, 0),
    (v_plan_id, v_day_id, v_ar, 'النصوص (يا أخي الإنسان) + القصة الفصل الخامس', 'study', 'high', 75, 1);

  -- Mission 29 (Major Mission — flagged for admin verification of exact subject)
  insert into public.plan_days (plan_id, day_number, title_ar, title_en, is_major_day, sort_order)
  values (v_plan_id, 29, 'Mission 29 — مهمة كبيرة', 'Mission 29 — Major Mission', true, 29) returning id into v_day_id;
  insert into public.task_templates (plan_id, plan_day_id, subject_id, title_ar, kind, priority, estimated_minutes, position, needs_admin_verification, verification_note) values
    (v_plan_id, v_day_id, v_rv, '⭐ مراجعة الوحدة الثانية كاملة (4 دروس + مراجعة)', 'major_mission', 'critical', 120, 0, true, 'Subject label not explicitly specified in source text — please verify subject assignment in Admin > Study Plans.');

  -- Mission 30
  insert into public.plan_days (plan_id, day_number, title_ar, title_en, sort_order)
  values (v_plan_id, 30, 'Mission 30', 'Mission 30', 30) returning id into v_day_id;
  insert into public.task_templates (plan_id, plan_day_id, subject_id, title_ar, kind, priority, estimated_minutes, position) values
    (v_plan_id, v_day_id, v_en, 'Unit 5 – Lessons 3+4 + Writing', 'study', 'high', 90, 0),
    (v_plan_id, v_day_id, v_sp, 'أساليب تقييم المواقع + عملية التحسين التكراري للمواقع', 'study', 'medium', 60, 1);

  -- Mission 31
  insert into public.plan_days (plan_id, day_number, title_ar, title_en, sort_order)
  values (v_plan_id, 31, 'Mission 31', 'Mission 31', 31) returning id into v_day_id;
  insert into public.task_templates (plan_id, plan_day_id, subject_id, title_ar, kind, priority, estimated_minutes, position) values
    (v_plan_id, v_day_id, v_en, 'Grammar Unit 5 كاملة', 'study', 'high', 75, 0),
    (v_plan_id, v_day_id, v_en, 'The Lost World – Chapters 3+4+5', 'study', 'high', 90, 1);

  -- Mission 32 (Major Mission — flagged for admin verification of exact subject)
  insert into public.plan_days (plan_id, day_number, title_ar, title_en, is_major_day, sort_order)
  values (v_plan_id, 32, 'Mission 32 — مهمة كبيرة', 'Mission 32 — Major Mission', true, 32) returning id into v_day_id;
  insert into public.task_templates (plan_id, plan_day_id, subject_id, title_ar, kind, priority, estimated_minutes, position, needs_admin_verification, verification_note) values
    (v_plan_id, v_day_id, v_rv, '⭐ مراجعة الوحدة الثالثة كاملة (4 دروس + مراجعة)', 'major_mission', 'critical', 120, 0, true, 'Subject label not explicitly specified in source text — please verify subject assignment in Admin > Study Plans.');

  -- Initial version snapshot
  insert into public.plan_versions (plan_id, version_number, changelog)
  values (v_plan_id, 1, 'Initial 32-mission master schedule imported verbatim.')
  on conflict (plan_id, version_number) do nothing;
end;
$$;


-- Promote admin account once user has signed in at least once:
update public.profiles set role = 'super_admin' where lower(email) = lower('abdulrhman.contact.2026@gmail.com');
notify pgrst, 'reload schema';
