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
    description_ar = excluded.description_ar,
    description_en = excluded.description_en,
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
