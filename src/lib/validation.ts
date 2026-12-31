import { z } from "zod";

export const onboardingSchema = z.object({
  role: z.enum(["student", "parent"]),
  fullName: z.string().trim().min(2).max(100),
  locale: z.enum(["ar", "en"]).default("ar"),
});

export const startPlanSchema = z.object({
  planId: z.string().uuid(),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

export const createTaskSchema = z.object({
  assignmentId: z.string().uuid(),
  dayNumber: z.number().int().min(1).max(365),
  title: z.string().trim().min(1).max(240),
  description: z.string().trim().max(2000).optional().nullable(),
  personalNotes: z.string().trim().max(2000).optional().nullable(),
  subjectId: z.string().uuid().optional().nullable(),
  priority: z.enum(["low", "medium", "high", "critical"]).default("medium"),
  estimatedMinutes: z.number().int().min(0).max(600).default(60),
});

export const updateTaskSchema = z.object({
  id: z.string().uuid(),
  title: z.string().trim().min(1).max(240).optional(),
  description: z.string().trim().max(2000).optional().nullable(),
  personalNotes: z.string().trim().max(2000).optional().nullable(),
  subjectId: z.string().uuid().optional().nullable(),
  priority: z.enum(["low", "medium", "high", "critical"]).optional(),
  status: z.enum(["pending", "in_progress", "completed", "skipped", "archived"]).optional(),
  estimatedMinutes: z.number().int().min(0).max(600).optional(),
  dayNumber: z.number().int().min(1).max(365).optional(),
  position: z.number().int().min(0).optional(),
});

export const splitTaskSchema = z.object({
  parentTaskId: z.string().uuid(),
  subtasks: z.array(z.string().trim().min(1).max(200)).min(2).max(10),
});

export const mergeTasksSchema = z.object({
  taskIds: z.array(z.string().uuid()).min(2).max(10),
  mergedTitle: z.string().trim().min(1).max(240),
});

export const noteSchema = z.object({
  title: z.string().trim().min(1).max(180),
  content: z.string().max(10000).default(""),
  subjectId: z.string().uuid().optional().nullable(),
  taskId: z.string().uuid().optional().nullable(),
  isSharedWithParents: z.boolean().default(false),
});

export const encouragementSchema = z.object({
  studentId: z.string().uuid(),
  message: z.string().trim().min(1).max(500),
});

export const invitationCodeSchema = z.object({
  code: z.string().trim().min(6).max(20),
});

export const planAdminSchema = z.object({
  titleAr: z.string().trim().min(2).max(180),
  titleEn: z.string().trim().min(2).max(180),
  descriptionAr: z.string().trim().max(1000).optional().nullable(),
  descriptionEn: z.string().trim().max(1000).optional().nullable(),
  totalDays: z.number().int().min(1).max(365).default(30),
  status: z.enum(["draft", "published", "archived"]).default("draft"),
});

export const subjectAdminSchema = z.object({
  slug: z.string().trim().regex(/^[a-z0-9-]+$/).min(2).max(40),
  nameAr: z.string().trim().min(2).max(80),
  nameEn: z.string().trim().min(2).max(80),
  colorHex: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
  badgeBgHex: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
  iconName: z.string().trim().min(2).max(40).default("book-open"),
});
