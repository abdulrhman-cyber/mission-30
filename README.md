# MISSION 30

**30 Days. Every Task. One Mission.**

A multi-role educational productivity platform built with Next.js (App Router), TypeScript (strict mode), Tailwind CSS, Supabase (PostgreSQL + Auth + Google OAuth + Row Level Security), `dnd-kit`, `recharts`, `lucide-react`, and `zod`.

## Features Implemented

- **Three strictly separated roles**: `super_admin`, `student`, and `parent`, enforced via PostgreSQL RLS policies and server-side layout guards.
- **Arabic RTL default & full English LTR support**, light/dark/system theme modes, mobile-first layout, and installable PWA (`manifest.webmanifest`, `sw.js`, SVG icons).
- **Exact 32-mission master study plan** seeded in `supabase/seed.sql` using dynamic relative days (`Day 1..32`, no fixed calendar dates). Missions `27`, `29`, and `32` are flagged with `needs_admin_verification = true` because the source schedule did not specify their exact subject label.
- **Student Dashboard (`/student`)**: DAY XX / Total indicator, `START TODAY'S MISSION`, optimistic task completion with rollback on failure, streaks, upcoming tasks, and parent encouragement messages.
- **Dynamic Plan Editor (`/student/planner`)**: Real `dnd-kit` drag-and-drop between days and within days (pointer, touch, and keyboard sensors), accessible Move Task modal, task creation/editing/duplication/deletion, task splitting (preserving `parent_task_id`), task merging (preserving `merged_from_ids`), subject filter, and auto-save status indicator (`Saving...` / `Saved` / `Save failed`).
- **Transactional Smart Day Rollover**: PostgreSQL RPC `rollover_student_day` with row locking (`FOR UPDATE`), idempotency key protection, full snapshot storage, and `undo_rollover_operation`.
- **Parent Dashboard (`/parent`)**: Read-only monitoring, invitation code redemption, subject progress chart, delayed tasks list, activity history, encouragement messaging, and weekly report (`/parent/reports`).
- **Secure Parent-Student Linking**: 8-character one-time invitation codes hashed with SHA-256, 48-hour expiration, explicit student approval/rejection, and revocable access.
- **Super Admin Dashboard (`/admin`)**: Platform overview, study plan management (create, publish, duplicate, archive), flagged template review banner, student/parent account management (search, suspend/restore), subjects legend, and activity logs.
- **Notes (`/student/notes`)**: Private notes with subject filter, task linking, search, and explicit share-with-parents toggle.
- **Notifications (`/student/notifications`)**: In-app notifications and per-category preferences in Settings.

## Database Architecture

Run the SQL files in Supabase SQL Editor in this exact order:

1. `supabase/migrations/0001_initial_schema.sql`
2. `supabase/migrations/0002_rls_policies.sql`
3. `supabase/migrations/0003_functions_and_rollover.sql`
4. `supabase/seed.sql`

### Promoting the First Super Admin (Server-Side Only)

Self-assignment of `super_admin` is blocked by both `complete_onboarding` RPC and the `trg_prevent_role_escalation` trigger. After signing in once via Google OAuth and completing onboarding:

```sql
update public.profiles
set role = 'super_admin'
where email = 'your-admin-email@example.com';
```

## Required Environment Variables

Copy `.env.example` to `.env.local`:

```env
NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_KEY
SUPABASE_SERVICE_ROLE_KEY=YOUR_SUPABASE_SERVICE_ROLE_KEY
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

> Never expose `SUPABASE_SERVICE_ROLE_KEY` in client components or `NEXT_PUBLIC_*` variables.

## Google OAuth Setup

1. Create a project in [Google Cloud Console](https://console.cloud.google.com/).
2. Configure OAuth consent screen and create an OAuth 2.0 Web Client.
3. Add authorized redirect URI from Supabase: `https://YOUR_PROJECT_REF.supabase.co/auth/v1/callback`.
4. In Supabase Dashboard → Authentication → Providers → Google, enable Google and paste Client ID & Client Secret.
5. In Supabase Dashboard → Authentication → URL Configuration, add:
   - `http://localhost:3000/auth/callback`
   - `https://your-production-domain.vercel.app/auth/callback`

## Local Development

```bash
npm install
npm run typecheck
npm run lint
npm run build
npm run dev
```

## Vercel Deployment

1. Push the repository to GitHub and import into Vercel.
2. Add the environment variables from `.env.example`.
3. Update `NEXT_PUBLIC_SITE_URL` to your Vercel domain and add the callback URL in Supabase Auth settings.
4. Deploy.
