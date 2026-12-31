export type UserRole = "super_admin" | "student" | "parent";
export type AccountStatus = "active" | "suspended";
export type PlanStatus = "draft" | "published" | "archived";
export type TaskPriority = "low" | "medium" | "high" | "critical";
export type TaskStatus = "pending" | "in_progress" | "completed" | "skipped" | "archived";
export type TaskKind = "study" | "major_mission" | "rest_day" | "personal" | "subtask" | "merged";
export type LinkStatus = "pending" | "active" | "revoked" | "rejected";
export type Locale = "ar" | "en";
export type ThemeMode = "light" | "dark" | "system";

export interface Profile {
  id: string;
  email: string;
  full_name: string;
  avatar_url: string | null;
  role: UserRole;
  status: AccountStatus;
  locale: Locale;
  theme: ThemeMode;
  privacy_share_notes: boolean;
  onboarded_at: string;
  last_active_at: string;
  created_at: string;
  updated_at: string;
}

export interface StudentRecord {
  id: string;
  grade_level: string | null;
  target_exam_name: string | null;
  daily_study_goal_minutes: number;
  streak_days: number;
  longest_streak_days: number;
  last_study_date: string | null;
}

export interface Subject {
  id: string;
  slug: string;
  name_ar: string;
  name_en: string;
  color_hex: string;
  badge_bg_hex: string;
  icon_name: string;
  sort_order: number;
  is_active: boolean;
}

export interface StudyPlan {
  id: string;
  slug: string;
  title_ar: string;
  title_en: string;
  description_ar: string | null;
  description_en: string | null;
  status: PlanStatus;
  total_days: number;
  is_master: boolean;
  source_plan_id: string | null;
  current_version_number: number;
  published_at: string | null;
  archived_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface PlanDay {
  id: string;
  plan_id: string;
  day_number: number;
  title_ar: string;
  title_en: string;
  is_rest_day: boolean;
  is_major_day: boolean;
  sort_order: number;
}

export interface TaskTemplate {
  id: string;
  plan_id: string;
  plan_day_id: string;
  subject_id: string | null;
  title_ar: string;
  title_en: string | null;
  description: string | null;
  kind: TaskKind;
  priority: TaskPriority;
  estimated_minutes: number;
  position: number;
  needs_admin_verification: boolean;
  verification_note: string | null;
}

export interface StudentPlanAssignment {
  id: string;
  student_id: string;
  source_plan_id: string | null;
  source_version_number: number;
  title_ar: string;
  title_en: string;
  start_date: string;
  current_day_number: number;
  total_days: number;
  is_active: boolean;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface StudentPlanDay {
  id: string;
  assignment_id: string;
  student_id: string;
  day_number: number;
  title_ar: string;
  title_en: string;
  is_rest_day: boolean;
  is_major_day: boolean;
  is_completed: boolean;
  completed_at: string | null;
}

export interface Task {
  id: string;
  assignment_id: string;
  student_id: string;
  day_id: string;
  day_number: number;
  source_template_id: string | null;
  subject_id: string | null;
  parent_task_id: string | null;
  merged_from_ids: string[];
  title: string;
  description: string | null;
  personal_notes: string | null;
  kind: TaskKind;
  priority: TaskPriority;
  status: TaskStatus;
  estimated_minutes: number;
  position: number;
  is_personal: boolean;
  was_rolled_over: boolean;
  rollover_count: number;
  original_day_number: number | null;
  needs_admin_verification: boolean;
  completed_at: string | null;
  deleted_at: string | null;
  created_at: string;
  updated_at: string;
  subject?: Subject | null;
}

export interface RolloverOperation {
  id: string;
  assignment_id: string;
  student_id: string;
  from_day_number: number;
  to_day_number: number;
  moved_task_count: number;
  moved_task_ids: string[];
  new_day_number: number;
  idempotency_key: string;
  undone_at: string | null;
  created_at: string;
}

export interface ParentInvitation {
  id: string;
  student_id: string;
  code_preview: string;
  expires_at: string;
  used_at: string | null;
  revoked_at: string | null;
  created_at: string;
}

export interface ParentStudentLink {
  id: string;
  parent_id: string;
  student_id: string;
  status: LinkStatus;
  can_view_notes: boolean;
  approved_at: string | null;
  revoked_at: string | null;
  created_at: string;
  parent_profile?: Pick<Profile, "id" | "full_name" | "email" | "avatar_url"> | null;
  student_profile?: Pick<Profile, "id" | "full_name" | "email" | "avatar_url"> | null;
}

export interface EncouragementMessage {
  id: string;
  parent_id: string;
  student_id: string;
  message: string;
  read_at: string | null;
  created_at: string;
  parent_profile?: Pick<Profile, "id" | "full_name" | "avatar_url"> | null;
}

export interface Note {
  id: string;
  owner_id: string;
  subject_id: string | null;
  task_id: string | null;
  title: string;
  content: string;
  is_shared_with_parents: boolean;
  created_at: string;
  updated_at: string;
  subject?: Subject | null;
}

export interface AppNotification {
  id: string;
  user_id: string;
  type:
    | "task_completed"
    | "parent_message"
    | "plan_published"
    | "parent_request"
    | "parent_approved"
    | "admin_announcement"
    | "day_rollover";
  title: string;
  body: string;
  href: string | null;
  read_at: string | null;
  created_at: string;
}

export interface ActivityLog {
  id: string;
  actor_id: string | null;
  subject_student_id: string | null;
  entity_type: string;
  entity_id: string | null;
  action: string;
  summary: string;
  metadata: Record<string, unknown>;
  created_at: string;
}

export interface SubjectProgress {
  subjectId: string;
  slug: string;
  nameAr: string;
  nameEn: string;
  colorHex: string;
  total: number;
  completed: number;
  percentage: number;
}

export interface NotificationPreferences {
  user_id: string;
  task_completed: boolean;
  parent_messages: boolean;
  plan_updates: boolean;
  connection_requests: boolean;
  admin_announcements: boolean;
}
