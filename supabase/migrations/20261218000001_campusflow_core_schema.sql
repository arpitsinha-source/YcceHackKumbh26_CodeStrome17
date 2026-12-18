-- =====================================================================
-- CampusFlow — YCCE Smart Campus ERP
-- Migration 001: Core Normalized Schema (Additive & Idempotent)
-- Project: https://fqnnvkwyukmonwittvge.supabase.co
-- =====================================================================

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------
-- 1. Enums (created idempotently)
-- ---------------------------------------------------------------------
do $$ begin
  create type public.app_role as enum (
    'student',
    'parent',
    'faculty',
    'hod',
    'department_admin',
    'super_admin'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.attendance_status as enum (
    'present',
    'absent',
    'late',
    'excused',
    'pending_verification',
    'rejected'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.verification_method as enum (
    'face_gps',
    'qr_gps',
    'manual_faculty',
    'correction_approved'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.workflow_status as enum (
    'draft',
    'pending',
    'under_review',
    'changes_requested',
    'approved',
    'rejected',
    'cancelled',
    'issued',
    'committed'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.payment_status as enum (
    'pending',
    'initiated',
    'verified',
    'failed',
    'refund_requested',
    'refunded'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.notice_category as enum (
    'college_announcement',
    'emergency',
    'timetable_change',
    'attendance_warning',
    'fee_reminder',
    'examination',
    'result_published',
    'faculty_leave',
    'placement',
    'assignment',
    'event'
  );
exception when duplicate_object then null; end $$;

-- ---------------------------------------------------------------------
-- 2. Utility timestamp trigger
-- ---------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------
-- 3. Roles & Profiles (Canonical single user identity)
-- ---------------------------------------------------------------------
create table if not exists public.roles (
  id public.app_role primary key,
  display_name text not null,
  description text not null,
  hierarchy_level integer not null check (hierarchy_level between 1 and 100)
);

create table if not exists public.departments (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null unique,
  description text,
  building_name text,
  hod_profile_id uuid,
  contact_email text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.branches (
  id uuid primary key default gen_random_uuid(),
  department_id uuid not null references public.departments(id) on delete restrict,
  code text not null unique,
  name text not null,
  program_level text not null default 'B.Tech' check (program_level in ('B.Tech', 'M.Tech', 'MBA', 'Ph.D.')),
  duration_years integer not null default 4 check (duration_years between 1 and 6),
  intake integer,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.academic_years (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,           -- e.g. '2026-27'
  label text not null,                 -- e.g. 'AY 2026-27'
  start_date date not null,
  end_date date not null,
  is_current boolean not null default false,
  created_at timestamptz not null default now(),
  constraint academic_years_dates_chk check (end_date > start_date)
);

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  full_name text not null,
  phone text,
  avatar_url text,
  role public.app_role not null default 'student',
  department_id uuid references public.departments(id) on delete set null,
  is_active boolean not null default true,
  email_verified boolean not null default false,
  primary_provider text not null default 'supabase',
  firebase_uid text unique,
  consent_face_biometric boolean not null default false,
  consent_gps_location boolean not null default false,
  consent_updated_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Link optional external identities (Firebase <-> canonical Supabase user)
create table if not exists public.external_identity_links (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  provider text not null check (provider in ('firebase_password', 'firebase_google', 'supabase_google', 'supabase_password')),
  external_uid text not null,
  external_email text not null,
  verified_at timestamptz not null default now(),
  unique (provider, external_uid),
  unique (profile_id, provider)
);

-- Deferred FK for departments.hod_profile_id
do $$ begin
  alter table public.departments
    add constraint departments_hod_fk
    foreign key (hod_profile_id) references public.profiles(id) on delete set null;
exception when duplicate_object then null; end $$;

-- ---------------------------------------------------------------------
-- 4. System Settings (attendance threshold, operating hours, geofence)
-- ---------------------------------------------------------------------
create table if not exists public.system_settings (
  key text primary key,
  value jsonb not null,
  description text,
  updated_by uuid references public.profiles(id) on delete set null,
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- 5. Students, Parents, Faculty, Parent-Student Links
-- ---------------------------------------------------------------------
create table if not exists public.batches (
  id uuid primary key default gen_random_uuid(),
  branch_id uuid not null references public.branches(id) on delete cascade,
  academic_year_num integer not null check (academic_year_num between 1 and 4),
  semester integer not null check (semester between 1 and 8),
  division text not null,              -- e.g. 'A', 'B'
  batch_code text not null,            -- e.g. 'A1', 'A2', 'ALL'
  strength integer not null default 0,
  unique (branch_id, academic_year_num, division, batch_code)
);

create table if not exists public.students (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null unique references public.profiles(id) on delete cascade,
  enrollment_no text not null unique,
  branch_id uuid not null references public.branches(id) on delete restrict,
  academic_year_id uuid references public.academic_years(id) on delete set null,
  year_of_study integer not null check (year_of_study between 1 and 4),
  semester integer not null check (semester between 1 and 8),
  division text not null,
  batch_code text not null default 'A1',
  roll_no text,
  admission_year integer,
  guardian_phone text,
  address text,
  biometric_enrolled boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.parents (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null unique references public.profiles(id) on delete cascade,
  occupation text,
  emergency_phone text,
  created_at timestamptz not null default now()
);

create table if not exists public.parent_student_links (
  id uuid primary key default gen_random_uuid(),
  parent_profile_id uuid not null references public.profiles(id) on delete cascade,
  student_id uuid not null references public.students(id) on delete cascade,
  relationship text not null default 'Parent',
  is_verified boolean not null default false,
  verified_by uuid references public.profiles(id) on delete set null,
  verified_at timestamptz,
  created_at timestamptz not null default now(),
  unique (parent_profile_id, student_id)
);

create table if not exists public.faculty (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null unique references public.profiles(id) on delete cascade,
  employee_code text not null unique,
  department_id uuid not null references public.departments(id) on delete restrict,
  designation text not null,
  qualifications text[] not null default '{}',
  specializations text[] not null default '{}',
  max_weekly_hours integer not null default 18 check (max_weekly_hours between 4 and 40),
  joined_date date,
  is_placeholder boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- 6. Subjects, Classrooms & Campus Locations (3D locator linked)
-- ---------------------------------------------------------------------
create table if not exists public.subjects (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null,
  branch_id uuid not null references public.branches(id) on delete cascade,
  year_of_study integer not null check (year_of_study between 1 and 4),
  semester integer not null check (semester between 1 and 8),
  credits numeric(3,1) not null default 3.0 check (credits > 0),
  lecture_type text not null default 'theory' check (lecture_type in ('theory', 'lab', 'tutorial', 'project')),
  weekly_hours integer not null default 3 check (weekly_hours between 1 and 12),
  created_at timestamptz not null default now()
);

create table if not exists public.faculty_subjects (
  id uuid primary key default gen_random_uuid(),
  faculty_id uuid not null references public.faculty(id) on delete cascade,
  subject_id uuid not null references public.subjects(id) on delete cascade,
  expertise_level integer not null default 3 check (expertise_level between 1 and 5),
  unique (faculty_id, subject_id)
);

create table if not exists public.classrooms (
  id uuid primary key default gen_random_uuid(),
  room_code text not null unique,
  building_name text not null,
  floor_label text not null default 'Ground',
  room_type text not null default 'classroom' check (room_type in ('classroom', 'lab', 'auditorium', 'seminar_hall', 'library', 'canteen', 'parking', 'admin')),
  capacity integer not null default 60 check (capacity > 0),
  department_id uuid references public.departments(id) on delete set null,
  equipment text[] not null default '{}',
  map_x numeric(8,2),
  map_y numeric(8,2),
  map_z numeric(8,2),
  is_illustrative_location boolean not null default true,
  is_active boolean not null default true
);

-- ---------------------------------------------------------------------
-- 7. Timetable Engine (09:00–17:00, default lunch 13:00–14:00)
-- ---------------------------------------------------------------------
create table if not exists public.timetable_entries (
  id uuid primary key default gen_random_uuid(),
  academic_year_id uuid references public.academic_years(id) on delete set null,
  branch_id uuid not null references public.branches(id) on delete cascade,
  year_of_study integer not null check (year_of_study between 1 and 4),
  division text not null,
  batch_code text not null default 'ALL',
  day_of_week integer not null check (day_of_week between 1 and 6), -- 1=Mon..6=Sat
  start_time time not null,
  end_time time not null,
  subject_id uuid not null references public.subjects(id) on delete restrict,
  faculty_id uuid not null references public.faculty(id) on delete restrict,
  classroom_id uuid not null references public.classrooms(id) on delete restrict,
  substitute_faculty_id uuid references public.faculty(id) on delete set null,
  effective_from date not null default current_date,
  effective_to date,
  status text not null default 'active' check (status in ('active', 'substituted', 'rescheduled', 'cancelled')),
  change_reason text,
  version integer not null default 1,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint timetable_hours_chk check (start_time >= '09:00' and end_time <= '17:00' and end_time > start_time)
);

-- ---------------------------------------------------------------------
-- 8. Attendance Sessions, Records, Evidence & Correction Requests
-- ---------------------------------------------------------------------
create table if not exists public.attendance_sessions (
  id uuid primary key default gen_random_uuid(),
  timetable_entry_id uuid references public.timetable_entries(id) on delete set null,
  subject_id uuid not null references public.subjects(id) on delete restrict,
  faculty_id uuid not null references public.faculty(id) on delete restrict,
  branch_id uuid not null references public.branches(id) on delete restrict,
  year_of_study integer not null check (year_of_study between 1 and 4),
  division text not null,
  batch_code text not null default 'ALL',
  session_date date not null default current_date,
  start_time time not null,
  end_time time not null,
  qr_token_hash text,
  qr_expires_at timestamptz,
  is_open boolean not null default true,
  geofence_lat numeric(9,6),
  geofence_lng numeric(9,6),
  geofence_radius_m integer not null default 450,
  created_at timestamptz not null default now()
);

create table if not exists public.attendance (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.attendance_sessions(id) on delete cascade,
  student_id uuid not null references public.students(id) on delete cascade,
  subject_id uuid not null references public.subjects(id) on delete restrict,
  attendance_date date not null default current_date,
  status public.attendance_status not null,
  verification_method public.verification_method not null default 'manual_faculty',
  gps_lat numeric(9,6),
  gps_lng numeric(9,6),
  gps_accuracy_m numeric(8,2),
  gps_distance_m numeric(8,2),
  gps_verified boolean not null default false,
  face_verified boolean not null default false,
  face_liveness_status text not null default 'not_performed',
  rejection_reason text,
  is_late boolean not null default false,
  marked_by uuid references public.profiles(id) on delete set null,
  marked_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (session_id, student_id)
);

create table if not exists public.attendance_evidence (
  id uuid primary key default gen_random_uuid(),
  attendance_id uuid not null references public.attendance(id) on delete cascade,
  student_id uuid not null references public.students(id) on delete cascade,
  storage_path text not null,          -- private bucket path only; NEVER public URL
  mime_type text not null,
  file_size_bytes integer not null check (file_size_bytes > 0 and file_size_bytes <= 5242880),
  captured_at timestamptz not null default now(),
  verification_status text not null default 'pending' check (verification_status in ('pending', 'verified', 'rejected', 'expired')),
  reviewer_id uuid references public.profiles(id) on delete set null,
  reviewed_at timestamptz,
  reviewer_notes text,
  retention_until timestamptz not null default (now() + interval '90 days'),
  created_at timestamptz not null default now()
);

create table if not exists public.attendance_correction_requests (
  id uuid primary key default gen_random_uuid(),
  attendance_id uuid not null references public.attendance(id) on delete cascade,
  student_id uuid not null references public.students(id) on delete cascade,
  requested_status public.attendance_status not null default 'present',
  reason text not null,
  supporting_path text,
  status public.workflow_status not null default 'pending',
  reviewed_by uuid references public.profiles(id) on delete set null,
  reviewed_at timestamptz,
  review_notes text,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- 9. Faculty Leave, Substitutes & AI Scheduling Proposals
-- ---------------------------------------------------------------------
create table if not exists public.leave_requests (
  id uuid primary key default gen_random_uuid(),
  faculty_id uuid not null references public.faculty(id) on delete cascade,
  leave_type text not null default 'casual' check (leave_type in ('casual', 'medical', 'earned', 'academic', 'duty')),
  start_date date not null,
  end_date date not null,
  total_days integer generated always as ((end_date - start_date) + 1) stored,
  reason text not null,
  status public.workflow_status not null default 'pending',
  hod_notes text,
  reviewed_by uuid references public.profiles(id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint leave_dates_chk check (end_date >= start_date)
);

create table if not exists public.substitute_assignments (
  id uuid primary key default gen_random_uuid(),
  leave_request_id uuid not null references public.leave_requests(id) on delete cascade,
  timetable_entry_id uuid not null references public.timetable_entries(id) on delete cascade,
  original_faculty_id uuid not null references public.faculty(id) on delete restrict,
  substitute_faculty_id uuid not null references public.faculty(id) on delete restrict,
  assignment_date date not null,
  match_score numeric(5,2) not null default 0,
  score_breakdown jsonb not null default '{}'::jsonb,
  status public.workflow_status not null default 'pending',
  approved_by uuid references public.profiles(id) on delete set null,
  approved_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.ai_scheduling_proposals (
  id uuid primary key default gen_random_uuid(),
  leave_request_id uuid references public.leave_requests(id) on delete set null,
  department_id uuid not null references public.departments(id) on delete cascade,
  title text not null,
  summary text not null,
  proposed_changes jsonb not null default '[]'::jsonb,
  conflicts jsonb not null default '[]'::jsonb,
  status public.workflow_status not null default 'pending',
  modification_request text,
  generated_by_model text not null default 'rule-engine-v1',
  requested_by uuid references public.profiles(id) on delete set null,
  approved_by uuid references public.profiles(id) on delete set null,
  approved_at timestamptz,
  committed_at timestamptz,
  reverted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- 10. Assignments & Submissions
-- ---------------------------------------------------------------------
create table if not exists public.assignments (
  id uuid primary key default gen_random_uuid(),
  subject_id uuid not null references public.subjects(id) on delete cascade,
  faculty_id uuid not null references public.faculty(id) on delete restrict,
  branch_id uuid not null references public.branches(id) on delete cascade,
  year_of_study integer not null check (year_of_study between 1 and 4),
  division text not null,
  title text not null,
  description text not null,
  attachment_path text,
  max_marks numeric(5,2) not null default 20 check (max_marks > 0),
  due_at timestamptz not null,
  is_published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.submissions (
  id uuid primary key default gen_random_uuid(),
  assignment_id uuid not null references public.assignments(id) on delete cascade,
  student_id uuid not null references public.students(id) on delete cascade,
  submission_text text,
  file_path text,
  submitted_at timestamptz not null default now(),
  status text not null default 'submitted' check (status in ('submitted', 'late', 'graded', 'resubmit_requested')),
  marks numeric(5,2),
  feedback text,
  graded_by uuid references public.profiles(id) on delete set null,
  graded_at timestamptz,
  unique (assignment_id, student_id)
);

-- ---------------------------------------------------------------------
-- 11. Results & Examinations
-- ---------------------------------------------------------------------
create table if not exists public.results (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students(id) on delete cascade,
  subject_id uuid not null references public.subjects(id) on delete restrict,
  academic_year_id uuid references public.academic_years(id) on delete set null,
  semester integer not null check (semester between 1 and 8),
  internal_marks numeric(5,2) not null default 0 check (internal_marks between 0 and 50),
  external_marks numeric(5,2) not null default 0 check (external_marks between 0 and 100),
  total_marks numeric(5,2) generated always as (internal_marks + external_marks) stored,
  max_marks numeric(5,2) not null default 100,
  grade text,
  grade_points numeric(3,1),
  is_backlog boolean not null default false,
  is_published boolean not null default false,
  published_by uuid references public.profiles(id) on delete set null,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (student_id, subject_id, semester)
);

-- ---------------------------------------------------------------------
-- 12. Fees, Payments & Receipts (server-verified only; no card/CVV data)
-- ---------------------------------------------------------------------
create table if not exists public.fees (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students(id) on delete cascade,
  academic_year_id uuid references public.academic_years(id) on delete set null,
  semester integer not null check (semester between 1 and 8),
  title text not null,
  breakdown jsonb not null default '[]'::jsonb,
  total_amount numeric(10,2) not null check (total_amount >= 0),
  paid_amount numeric(10,2) not null default 0 check (paid_amount >= 0),
  due_date date not null,
  status public.payment_status not null default 'pending',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  fee_id uuid not null references public.fees(id) on delete restrict,
  student_id uuid not null references public.students(id) on delete restrict,
  amount numeric(10,2) not null check (amount > 0),
  currency text not null default 'INR',
  gateway text not null default 'razorpay_test',
  gateway_order_id text,
  gateway_payment_id text unique,
  gateway_signature_verified boolean not null default false,
  status public.payment_status not null default 'initiated',
  refund_status text check (refund_status in ('none', 'requested', 'processing', 'completed', 'rejected')) default 'none',
  verified_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.receipts (
  id uuid primary key default gen_random_uuid(),
  receipt_no text not null unique,
  payment_id uuid not null unique references public.payments(id) on delete restrict,
  student_id uuid not null references public.students(id) on delete restrict,
  issued_amount numeric(10,2) not null,
  issued_at timestamptz not null default now(),
  verification_code text not null unique
);

-- ---------------------------------------------------------------------
-- 13. Certificates (authorization-gated, QR verifiable)
-- ---------------------------------------------------------------------
create table if not exists public.certificates (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students(id) on delete cascade,
  certificate_type text not null check (certificate_type in ('bonafide', 'leaving', 'character', 'fee_clearance', 'conduct', 'custom')),
  purpose text not null,
  status public.workflow_status not null default 'pending',
  verification_code text unique,
  approved_by uuid references public.profiles(id) on delete set null,
  approved_at timestamptz,
  issued_at timestamptz,
  rejection_reason text,
  pdf_storage_path text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- 14. Notices & Instant Notifications
-- ---------------------------------------------------------------------
create table if not exists public.notices (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  body text not null,
  category public.notice_category not null default 'college_announcement',
  is_public boolean not null default false,
  is_pinned boolean not null default false,
  target_roles public.app_role[] not null default '{student,faculty,hod,parent,department_admin,super_admin}',
  target_department_id uuid references public.departments(id) on delete set null,
  target_year integer check (target_year is null or target_year between 1 and 4),
  target_division text,
  attachment_path text,
  published_by uuid references public.profiles(id) on delete set null,
  expires_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  recipient_profile_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  message text not null,
  category public.notice_category not null default 'college_announcement',
  link_path text,
  is_read boolean not null default false,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- 15. Placement & Career Portal
-- ---------------------------------------------------------------------
create table if not exists public.placement_drives (
  id uuid primary key default gen_random_uuid(),
  company_name text not null,
  role_title text not null,
  package_details text,
  eligibility_branches text[] not null default '{}',
  min_cgpa numeric(4,2) not null default 6.0,
  max_backlogs integer not null default 0,
  drive_date date,
  registration_deadline timestamptz,
  description text,
  status text not null default 'open' check (status in ('upcoming', 'open', 'closed', 'completed')),
  is_sample boolean not null default false,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.placement_records (
  id uuid primary key default gen_random_uuid(),
  drive_id uuid references public.placement_drives(id) on delete cascade,
  student_id uuid not null references public.students(id) on delete cascade,
  resume_storage_path text,
  status text not null default 'applied' check (status in ('applied', 'shortlisted', 'interview_scheduled', 'selected', 'rejected', 'withdrawn')),
  interview_at timestamptz,
  notes text,
  applied_at timestamptz not null default now(),
  unique (drive_id, student_id)
);

-- ---------------------------------------------------------------------
-- 16. Contact Inquiries (Public Website) & Audit Logs
-- ---------------------------------------------------------------------
create table if not exists public.contact_inquiries (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  email text not null,
  phone text,
  subject text not null,
  message text not null,
  status text not null default 'new' check (status in ('new', 'in_progress', 'resolved')),
  created_at timestamptz not null default now()
);

create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_profile_id uuid references public.profiles(id) on delete set null,
  actor_role public.app_role,
  action text not null,
  entity_type text not null,
  entity_id text,
  before_state jsonb,
  after_state jsonb,
  ip_address text,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- 17. Indexes
-- ---------------------------------------------------------------------
create index if not exists idx_profiles_role on public.profiles(role);
create index if not exists idx_profiles_dept on public.profiles(department_id);
create index if not exists idx_students_branch_yr on public.students(branch_id, year_of_study, division);
create index if not exists idx_timetable_lookup on public.timetable_entries(branch_id, year_of_study, division, day_of_week);
create index if not exists idx_timetable_faculty on public.timetable_entries(faculty_id, day_of_week);
create index if not exists idx_attendance_student_subj on public.attendance(student_id, subject_id, attendance_date);
create index if not exists idx_attendance_session on public.attendance(session_id);
create index if not exists idx_evidence_attendance on public.attendance_evidence(attendance_id);
create index if not exists idx_assignments_target on public.assignments(branch_id, year_of_study, division, due_at);
create index if not exists idx_notifications_user_unread on public.notifications(recipient_profile_id, is_read, created_at desc);
create index if not exists idx_notices_public on public.notices(is_public, created_at desc);
create index if not exists idx_fees_student on public.fees(student_id, status);
create index if not exists idx_audit_logs_created on public.audit_logs(created_at desc);
create index if not exists idx_audit_logs_entity on public.audit_logs(entity_type, entity_id);

-- ---------------------------------------------------------------------
-- 18. updated_at Triggers
-- ---------------------------------------------------------------------
do $$
declare tbl text;
begin
  foreach tbl in array array[
    'departments', 'branches', 'profiles', 'students', 'faculty',
    'timetable_entries', 'attendance', 'leave_requests',
    'ai_scheduling_proposals', 'assignments', 'results', 'fees', 'certificates'
  ] loop
    execute format('drop trigger if exists trg_%I_updated_at on public.%I', tbl, tbl);
    execute format(
      'create trigger trg_%I_updated_at before update on public.%I for each row execute function public.set_updated_at()',
      tbl, tbl
    );
  end loop;
end $$;

-- ---------------------------------------------------------------------
-- 19. Auto-create Profile on Supabase Auth Signup (lowest-privilege role)
-- Never trust client-supplied elevated roles!
-- ---------------------------------------------------------------------
create or replace function public.handle_new_auth_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, full_name, role, email_verified, primary_provider)
  values (
    new.id,
    lower(new.email),
    coalesce(new.raw_user_meta_data ->> 'full_name', split_part(new.email, '@', 1)),
    'student',
    coalesce(new.email_confirmed_at is not null, false),
    coalesce(new.raw_app_meta_data ->> 'provider', 'supabase')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_auth_user();
