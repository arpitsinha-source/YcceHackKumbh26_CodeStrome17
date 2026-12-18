-- =====================================================================
-- CampusFlow — YCCE Smart Campus ERP
-- Migration 002: Strict Row Level Security (RLS) & Private Storage
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. Security-definer helper functions (avoid RLS recursion)
-- ---------------------------------------------------------------------
create or replace function public.current_app_role()
returns public.app_role language sql stable security definer set search_path = public as $$
  select role from public.profiles where id = auth.uid() and is_active = true
$$;

create or replace function public.current_department_id()
returns uuid language sql stable security definer set search_path = public as $$
  select department_id from public.profiles where id = auth.uid() and is_active = true
$$;

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce(public.current_app_role() in ('super_admin', 'department_admin'), false)
$$;

create or replace function public.is_staff()
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce(public.current_app_role() in ('faculty', 'hod', 'department_admin', 'super_admin'), false)
$$;

create or replace function public.is_parent_of(p_student_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.parent_student_links psl
    where psl.parent_profile_id = auth.uid()
      and psl.student_id = p_student_id
      and psl.is_verified = true
  )
$$;

create or replace function public.owns_student(p_student_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.students s where s.id = p_student_id and s.profile_id = auth.uid()
  )
$$;

create or replace function public.owns_faculty(p_faculty_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.faculty f where f.id = p_faculty_id and f.profile_id = auth.uid()
  )
$$;

-- ---------------------------------------------------------------------
-- 2. Enable RLS on ALL public tables
-- ---------------------------------------------------------------------
do $$
declare tbl text;
begin
  foreach tbl in array array[
    'roles', 'departments', 'branches', 'academic_years', 'profiles',
    'external_identity_links', 'system_settings', 'batches', 'students',
    'parents', 'parent_student_links', 'faculty', 'subjects', 'faculty_subjects',
    'classrooms', 'timetable_entries', 'attendance_sessions', 'attendance',
    'attendance_evidence', 'attendance_correction_requests', 'leave_requests',
    'substitute_assignments', 'ai_scheduling_proposals', 'assignments',
    'submissions', 'results', 'fees', 'payments', 'receipts', 'certificates',
    'notices', 'notifications', 'placement_drives', 'placement_records',
    'contact_inquiries', 'audit_logs'
  ] loop
    execute format('alter table public.%I enable row level security', tbl);
  end loop;
end $$;

-- ---------------------------------------------------------------------
-- 3. Public catalog / reference read policies
-- ---------------------------------------------------------------------
drop policy if exists roles_read on public.roles;
create policy roles_read on public.roles for select using (true);

drop policy if exists departments_read on public.departments;
create policy departments_read on public.departments for select using (true);
drop policy if exists departments_write on public.departments;
create policy departments_write on public.departments for all using (public.current_app_role() = 'super_admin') with check (public.current_app_role() = 'super_admin');

drop policy if exists branches_read on public.branches;
create policy branches_read on public.branches for select using (true);
drop policy if exists branches_write on public.branches;
create policy branches_write on public.branches for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists academic_years_read on public.academic_years;
create policy academic_years_read on public.academic_years for select using (true);
drop policy if exists academic_years_write on public.academic_years;
create policy academic_years_write on public.academic_years for all using (public.current_app_role() = 'super_admin') with check (public.current_app_role() = 'super_admin');

drop policy if exists classrooms_read on public.classrooms;
create policy classrooms_read on public.classrooms for select using (true);
drop policy if exists classrooms_write on public.classrooms;
create policy classrooms_write on public.classrooms for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists subjects_read on public.subjects;
create policy subjects_read on public.subjects for select using (true);
drop policy if exists subjects_write on public.subjects;
create policy subjects_write on public.subjects for all using (public.is_admin() or public.current_app_role() = 'hod') with check (public.is_admin() or public.current_app_role() = 'hod');

-- ---------------------------------------------------------------------
-- 4. Profiles & External Identity Links (no self role-escalation!)
-- ---------------------------------------------------------------------
drop policy if exists profiles_select on public.profiles;
create policy profiles_select on public.profiles for select using (
  id = auth.uid()
  or public.is_admin()
  or (public.current_app_role() = 'hod' and department_id = public.current_department_id())
  or (public.current_app_role() = 'faculty' and role in ('student', 'faculty', 'hod'))
);

drop policy if exists profiles_update_self on public.profiles;
create policy profiles_update_self on public.profiles for update
  using (id = auth.uid() or public.current_app_role() = 'super_admin')
  with check (
    (id = auth.uid() and role = (select p.role from public.profiles p where p.id = auth.uid()))
    or public.current_app_role() = 'super_admin'
  );

drop policy if exists ext_links_select on public.external_identity_links;
create policy ext_links_select on public.external_identity_links for select using (
  profile_id = auth.uid() or public.current_app_role() = 'super_admin'
);

-- ---------------------------------------------------------------------
-- 5. System Settings
-- ---------------------------------------------------------------------
drop policy if exists settings_read on public.system_settings;
create policy settings_read on public.system_settings for select using (auth.uid() is not null);
drop policy if exists settings_write on public.system_settings;
create policy settings_write on public.system_settings for all
  using (public.current_app_role() = 'super_admin')
  with check (public.current_app_role() = 'super_admin');

-- ---------------------------------------------------------------------
-- 6. Students, Parents, Parent Links, Faculty
-- ---------------------------------------------------------------------
drop policy if exists batches_read on public.batches;
create policy batches_read on public.batches for select using (auth.uid() is not null);
drop policy if exists batches_write on public.batches;
create policy batches_write on public.batches for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists students_select on public.students;
create policy students_select on public.students for select using (
  profile_id = auth.uid()
  or public.is_parent_of(id)
  or public.is_staff()
);
drop policy if exists students_admin_write on public.students;
create policy students_admin_write on public.students for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists parents_select on public.parents;
create policy parents_select on public.parents for select using (profile_id = auth.uid() or public.is_admin());

drop policy if exists psl_select on public.parent_student_links;
create policy psl_select on public.parent_student_links for select using (
  parent_profile_id = auth.uid() or public.owns_student(student_id) or public.is_admin()
);
drop policy if exists psl_admin_write on public.parent_student_links;
create policy psl_admin_write on public.parent_student_links for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists faculty_select on public.faculty;
create policy faculty_select on public.faculty for select using (true);
drop policy if exists faculty_admin_write on public.faculty;
create policy faculty_admin_write on public.faculty for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists faculty_subjects_select on public.faculty_subjects;
create policy faculty_subjects_select on public.faculty_subjects for select using (auth.uid() is not null);
drop policy if exists faculty_subjects_write on public.faculty_subjects;
create policy faculty_subjects_write on public.faculty_subjects for all using (public.is_admin() or public.current_app_role() = 'hod') with check (public.is_admin() or public.current_app_role() = 'hod');

-- ---------------------------------------------------------------------
-- 7. Timetable
-- ---------------------------------------------------------------------
drop policy if exists timetable_read on public.timetable_entries;
create policy timetable_read on public.timetable_entries for select using (auth.uid() is not null);
drop policy if exists timetable_write on public.timetable_entries;
create policy timetable_write on public.timetable_entries for all
  using (public.is_admin() or public.current_app_role() = 'hod')
  with check (public.is_admin() or public.current_app_role() = 'hod');

-- ---------------------------------------------------------------------
-- 8. Attendance, Sessions, Evidence (strictly private!) & Corrections
-- ---------------------------------------------------------------------
drop policy if exists att_sessions_select on public.attendance_sessions;
create policy att_sessions_select on public.attendance_sessions for select using (auth.uid() is not null);
drop policy if exists att_sessions_write on public.attendance_sessions;
create policy att_sessions_write on public.attendance_sessions for all
  using (public.is_staff())
  with check (public.is_staff());

drop policy if exists attendance_select on public.attendance;
create policy attendance_select on public.attendance for select using (
  public.owns_student(student_id)
  or public.is_parent_of(student_id)
  or public.is_staff()
);
drop policy if exists attendance_insert on public.attendance;
create policy attendance_insert on public.attendance for insert with check (
  public.is_staff()
  or (public.owns_student(student_id) and verification_method in ('face_gps', 'qr_gps'))
);
drop policy if exists attendance_update on public.attendance;
create policy attendance_update on public.attendance for update
  using (public.is_staff())
  with check (public.is_staff());

drop policy if exists evidence_select on public.attendance_evidence;
create policy evidence_select on public.attendance_evidence for select using (
  public.owns_student(student_id)
  or public.is_staff()
);
drop policy if exists evidence_insert on public.attendance_evidence;
create policy evidence_insert on public.attendance_evidence for insert with check (
  public.owns_student(student_id) or public.is_staff()
);
drop policy if exists evidence_review on public.attendance_evidence;
create policy evidence_review on public.attendance_evidence for update
  using (public.is_staff())
  with check (public.is_staff());

drop policy if exists corr_select on public.attendance_correction_requests;
create policy corr_select on public.attendance_correction_requests for select using (
  public.owns_student(student_id) or public.is_staff()
);
drop policy if exists corr_insert on public.attendance_correction_requests;
create policy corr_insert on public.attendance_correction_requests for insert with check (
  public.owns_student(student_id)
);
drop policy if exists corr_update on public.attendance_correction_requests;
create policy corr_update on public.attendance_correction_requests for update
  using (public.is_staff())
  with check (public.is_staff());

-- ---------------------------------------------------------------------
-- 9. Leave, Substitutes & AI Scheduling Proposals
-- ---------------------------------------------------------------------
drop policy if exists leave_select on public.leave_requests;
create policy leave_select on public.leave_requests for select using (
  public.owns_faculty(faculty_id)
  or public.current_app_role() in ('hod', 'department_admin', 'super_admin')
);
drop policy if exists leave_insert on public.leave_requests;
create policy leave_insert on public.leave_requests for insert with check (
  public.owns_faculty(faculty_id)
);
drop policy if exists leave_update on public.leave_requests;
create policy leave_update on public.leave_requests for update using (
  public.current_app_role() in ('hod', 'department_admin', 'super_admin')
  or (public.owns_faculty(faculty_id) and status = 'pending')
);

drop policy if exists sub_select on public.substitute_assignments;
create policy sub_select on public.substitute_assignments for select using (
  public.owns_faculty(original_faculty_id)
  or public.owns_faculty(substitute_faculty_id)
  or public.current_app_role() in ('hod', 'department_admin', 'super_admin')
);
drop policy if exists sub_write on public.substitute_assignments;
create policy sub_write on public.substitute_assignments for all using (
  public.current_app_role() in ('hod', 'department_admin', 'super_admin')
);

drop policy if exists ai_prop_select on public.ai_scheduling_proposals;
create policy ai_prop_select on public.ai_scheduling_proposals for select using (
  public.current_app_role() in ('hod', 'department_admin', 'super_admin')
);
drop policy if exists ai_prop_write on public.ai_scheduling_proposals;
create policy ai_prop_write on public.ai_scheduling_proposals for all using (
  public.current_app_role() in ('hod', 'department_admin', 'super_admin')
);

-- ---------------------------------------------------------------------
-- 10. Assignments & Submissions
-- ---------------------------------------------------------------------
drop policy if exists assignments_select on public.assignments;
create policy assignments_select on public.assignments for select using (auth.uid() is not null);
drop policy if exists assignments_write on public.assignments;
create policy assignments_write on public.assignments for all using (public.is_staff()) with check (public.is_staff());

drop policy if exists submissions_select on public.submissions;
create policy submissions_select on public.submissions for select using (
  public.owns_student(student_id)
  or public.is_parent_of(student_id)
  or public.is_staff()
);
drop policy if exists submissions_insert on public.submissions;
create policy submissions_insert on public.submissions for insert with check (
  public.owns_student(student_id)
);
drop policy if exists submissions_update on public.submissions;
create policy submissions_update on public.submissions for update using (
  public.owns_student(student_id) or public.is_staff()
);

-- ---------------------------------------------------------------------
-- 11. Results (only authorized staff publish/modify)
-- ---------------------------------------------------------------------
drop policy if exists results_select on public.results;
create policy results_select on public.results for select using (
  (is_published = true and (public.owns_student(student_id) or public.is_parent_of(student_id)))
  or public.is_staff()
);
drop policy if exists results_write on public.results;
create policy results_write on public.results for all using (public.is_staff()) with check (public.is_staff());

-- ---------------------------------------------------------------------
-- 12. Fees, Payments & Receipts (no client-side payment verification!)
-- ---------------------------------------------------------------------
drop policy if exists fees_select on public.fees;
create policy fees_select on public.fees for select using (
  public.owns_student(student_id)
  or public.is_parent_of(student_id)
  or public.is_admin()
);
drop policy if exists fees_admin_write on public.fees;
create policy fees_admin_write on public.fees for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists payments_select on public.payments;
create policy payments_select on public.payments for select using (
  public.owns_student(student_id)
  or public.is_parent_of(student_id)
  or public.is_admin()
);
-- Clients can only insert 'initiated' payments; verification happens in Edge Function via service_role.
drop policy if exists payments_insert_initiated on public.payments;
create policy payments_insert_initiated on public.payments for insert with check (
  (public.owns_student(student_id) or public.is_parent_of(student_id))
  and status = 'initiated'
  and gateway_signature_verified = false
);

drop policy if exists receipts_select on public.receipts;
create policy receipts_select on public.receipts for select using (
  public.owns_student(student_id)
  or public.is_parent_of(student_id)
  or public.is_admin()
);

-- ---------------------------------------------------------------------
-- 13. Certificates
-- ---------------------------------------------------------------------
drop policy if exists certs_select on public.certificates;
create policy certs_select on public.certificates for select using (
  public.owns_student(student_id)
  or public.is_parent_of(student_id)
  or public.current_app_role() in ('hod', 'department_admin', 'super_admin')
);
drop policy if exists certs_insert on public.certificates;
create policy certs_insert on public.certificates for insert with check (
  public.owns_student(student_id) and status = 'pending' and verification_code is null
);
drop policy if exists certs_admin_update on public.certificates;
create policy certs_admin_update on public.certificates for update using (
  public.current_app_role() in ('hod', 'department_admin', 'super_admin')
);

-- ---------------------------------------------------------------------
-- 14. Notices & Notifications
-- ---------------------------------------------------------------------
drop policy if exists notices_select on public.notices;
create policy notices_select on public.notices for select using (
  is_public = true
  or public.is_admin()
  or (auth.uid() is not null and public.current_app_role() = any(target_roles))
);
drop policy if exists notices_write on public.notices;
create policy notices_write on public.notices for all using (
  public.is_staff()
) with check (public.is_staff());

drop policy if exists notifications_select on public.notifications;
create policy notifications_select on public.notifications for select using (
  recipient_profile_id = auth.uid() or public.current_app_role() = 'super_admin'
);
drop policy if exists notifications_update_read on public.notifications;
create policy notifications_update_read on public.notifications for update
  using (recipient_profile_id = auth.uid())
  with check (recipient_profile_id = auth.uid());

-- ---------------------------------------------------------------------
-- 15. Placements
-- ---------------------------------------------------------------------
drop policy if exists drives_select on public.placement_drives;
create policy drives_select on public.placement_drives for select using (true);
drop policy if exists drives_write on public.placement_drives;
create policy drives_write on public.placement_drives for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists placement_records_select on public.placement_records;
create policy placement_records_select on public.placement_records for select using (
  public.owns_student(student_id) or public.is_admin() or public.current_app_role() = 'hod'
);
drop policy if exists placement_records_insert on public.placement_records;
create policy placement_records_insert on public.placement_records for insert with check (
  public.owns_student(student_id)
);

-- ---------------------------------------------------------------------
-- 16. Contact Inquiries & Audit Logs
-- ---------------------------------------------------------------------
drop policy if exists contact_insert_public on public.contact_inquiries;
create policy contact_insert_public on public.contact_inquiries for insert with check (true);
drop policy if exists contact_admin_read on public.contact_inquiries;
create policy contact_admin_read on public.contact_inquiries for select using (public.is_admin());

drop policy if exists audit_select on public.audit_logs;
create policy audit_select on public.audit_logs for select using (
  public.current_app_role() in ('super_admin', 'department_admin', 'hod')
);
drop policy if exists audit_insert on public.audit_logs;
create policy audit_insert on public.audit_logs for insert with check (
  actor_profile_id = auth.uid()
);

-- ---------------------------------------------------------------------
-- 17. Private Storage Buckets & Policies
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('attendance-evidence', 'attendance-evidence', false, 5242880, array['image/jpeg', 'image/png', 'image/webp']),
  ('assignment-files', 'assignment-files', false, 10485760, array['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'image/jpeg', 'image/png', 'text/plain', 'application/zip']),
  ('certificates', 'certificates', false, 5242880, array['application/pdf']),
  ('resumes', 'resumes', false, 5242880, array['application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document']),
  ('avatars', 'avatars', false, 2097152, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set public = false;

-- Selfie evidence: strictly private (student uploads own path, staff reads)
drop policy if exists evidence_storage_insert on storage.objects;
create policy evidence_storage_insert on storage.objects for insert with check (
  bucket_id = 'attendance-evidence'
  and auth.uid() is not null
  and (storage.foldername(name))[1] = auth.uid()::text
);
drop policy if exists evidence_storage_read on storage.objects;
create policy evidence_storage_read on storage.objects for select using (
  bucket_id = 'attendance-evidence'
  and (
    (storage.foldername(name))[1] = auth.uid()::text
    or public.is_staff()
  )
);

-- Resumes: student own folder + admins/HOD
drop policy if exists resumes_storage_rw on storage.objects;
create policy resumes_storage_rw on storage.objects for all using (
  bucket_id = 'resumes'
  and (
    (storage.foldername(name))[1] = auth.uid()::text
    or public.is_admin()
    or public.current_app_role() = 'hod'
  )
);

-- Assignments: authenticated read/upload own folder
drop policy if exists assignments_storage_read on storage.objects;
create policy assignments_storage_read on storage.objects for select using (
  bucket_id = 'assignment-files' and auth.uid() is not null
);
drop policy if exists assignments_storage_insert on storage.objects;
create policy assignments_storage_insert on storage.objects for insert with check (
  bucket_id = 'assignment-files'
  and auth.uid() is not null
  and (storage.foldername(name))[1] = auth.uid()::text
);

-- ---------------------------------------------------------------------
-- 18. Realtime Publications (safe idempotent registration)
-- ---------------------------------------------------------------------
do $$
declare tbl text;
begin
  foreach tbl in array array['notifications', 'notices', 'timetable_entries', 'attendance', 'leave_requests'] loop
    begin
      execute format('alter publication supabase_realtime add table public.%I', tbl);
    exception when duplicate_object then null;
    end;
  end loop;
end $$;
