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
