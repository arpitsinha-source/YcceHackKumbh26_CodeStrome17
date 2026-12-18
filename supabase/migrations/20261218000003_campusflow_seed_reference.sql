-- =====================================================================
-- CampusFlow — YCCE Smart Campus ERP
-- Migration 003: Authentic YCCE Reference Data (Idempotent)
-- NOTE: No fabricated rankings, placement numbers, or real faculty names.
-- =====================================================================

insert into public.roles (id, display_name, description, hierarchy_level) values
  ('student', 'Student', 'Access personal timetable, attendance, assignments, results, fees, certificates and placements.', 10),
  ('parent', 'Parent / Guardian', 'Read-only access to explicitly linked verified student records.', 15),
  ('faculty', 'Faculty', 'Manage assigned lectures, mark attendance, evaluate assignments, enter marks and apply for leave.', 40),
  ('hod', 'Head of Department', 'Monitor department metrics, approve leaves/substitutes, review AI timetable proposals.', 60),
  ('department_admin', 'Department Admin', 'Manage department users, subjects, classrooms, notices and reports.', 80),
  ('super_admin', 'Super Admin', 'Full institutional governance, role management, settings, security and audit monitoring.', 100)
on conflict (id) do update set
  display_name = excluded.display_name,
  description = excluded.description,
  hierarchy_level = excluded.hierarchy_level;

insert into public.system_settings (key, value, description) values
  ('attendance_min_percent', '75'::jsonb, 'Default minimum attendance threshold percentage.'),
  ('operating_hours', '{"start":"09:00","end":"17:00","lunch_start":"13:00","lunch_end":"14:00","slot_minutes":60}'::jsonb, 'Campus daily lecture operating hours and default lunch break.'),
  ('campus_geofence', '{"lat":21.0954,"lng":78.9786,"radius_m":450,"note":"Approximate Wanadongri campus centroid; verify exact survey coordinates before enforcement."}'::jsonb, 'Campus GPS geofence for smart attendance validation.'),
  ('evidence_retention_days', '90'::jsonb, 'Default retention window in days for selfie attendance evidence.')
on conflict (key) do nothing;

insert into public.academic_years (code, label, start_date, end_date, is_current) values
  ('2025-26', 'AY 2025-26', '2025-07-01', '2026-06-30', false),
  ('2026-27', 'AY 2026-27', '2026-07-01', '2027-06-30', true)
on conflict (code) do nothing;

-- Authentic YCCE Departments (per ycce.edu)
insert into public.departments (code, name, building_name, contact_email, description) values
  ('CT', 'Computer Technology', 'CT & IT Academic Block (Illustrative)', 'principal@ycce.edu', 'Department of Computer Technology offering UG, PG and research programs.'),
  ('CSE', 'Computer Science & Engineering', 'Computing Block (Illustrative)', 'principal@ycce.edu', 'Core CSE and emerging computing specializations including AI & ML, IoT and Design.'),
  ('IT', 'Information Technology', 'CT & IT Academic Block (Illustrative)', 'principal@ycce.edu', 'Information Technology department focusing on software engineering, networks and data systems.'),
  ('AIDS', 'Artificial Intelligence & Data Science', 'Computing Block (Illustrative)', 'principal@ycce.edu', 'Interdisciplinary department in AI, machine learning, and data engineering.'),
  ('ETC', 'Electronics & Telecommunication Engineering', 'Electronics Block (Illustrative)', 'principal@ycce.edu', 'Department of Electronics & Telecommunication Engineering.'),
  ('EE-EL', 'Electronics Engineering', 'Electronics Block (Illustrative)', 'principal@ycce.edu', 'Department of Electronics Engineering and VLSI Design & Technology.'),
  ('EL', 'Electrical Engineering', 'Core Engineering Block (Illustrative)', 'principal@ycce.edu', 'Department of Electrical Engineering (Electronics & Power).'),
  ('ME', 'Mechanical Engineering', 'Mechanical Block (Illustrative)', 'principal@ycce.edu', 'Department of Mechanical Engineering, thermal, design and manufacturing labs.'),
  ('CE', 'Civil Engineering', 'Civil Engineering Block (Illustrative)', 'principal@ycce.edu', 'Department of Civil Engineering, structural and environmental laboratories.'),
  ('MBA', 'Management Studies (MBA)', 'Main Administrative Block (Illustrative)', 'principal@ycce.edu', 'Postgraduate Master of Business Administration program.')
on conflict (code) do nothing;

-- Authentic YCCE Branches
insert into public.branches (department_id, code, name, program_level, duration_years)
select d.id, v.code, v.name, v.level, v.dur
from (values
  ('CT', 'CT', 'Computer Technology', 'B.Tech', 4),
  ('CSE', 'CSE', 'Computer Science & Engineering', 'B.Tech', 4),
  ('CSE', 'CSE-AIML', 'Computer Science & Engineering (AI & ML)', 'B.Tech', 4),
  ('CSE', 'CSE-IOT', 'Computer Science & Engineering (IoT)', 'B.Tech', 4),
  ('CSE', 'CSD', 'Computer Science & Design', 'B.Tech', 4),
  ('IT', 'IT', 'Information Technology', 'B.Tech', 4),
  ('AIDS', 'AIDS', 'Artificial Intelligence & Data Science', 'B.Tech', 4),
  ('ETC', 'ETC', 'Electronics & Telecommunication Engineering', 'B.Tech', 4),
  ('EE-EL', 'EE-EL', 'Electronics Engineering', 'B.Tech', 4),
  ('EE-EL', 'VLSI', 'Electronics Engineering (VLSI Design & Technology)', 'B.Tech', 4),
  ('EL', 'EL', 'Electrical Engineering (Electronics & Power)', 'B.Tech', 4),
  ('ME', 'ME', 'Mechanical Engineering', 'B.Tech', 4),
  ('CE', 'CE', 'Civil Engineering', 'B.Tech', 4),
  ('MBA', 'MBA', 'Master of Business Administration', 'MBA', 2)
) as v(dept_code, code, name, level, dur)
join public.departments d on d.code = v.dept_code
on conflict (code) do nothing;

-- Campus rooms / illustrative 3D locator markers
insert into public.classrooms (room_code, building_name, floor_label, room_type, capacity, map_x, map_y, map_z, is_illustrative_location) values
  ('ADMIN-01', 'Main Administrative Block', 'Ground', 'admin', 40, 0, 2, -18, true),
  ('CT-201', 'CT & IT Academic Block', '2nd Floor', 'classroom', 66, -18, 4, -6, true),
  ('CT-LAB-1', 'CT & IT Academic Block', '1st Floor', 'lab', 36, -18, 2, -2, true),
  ('CSE-301', 'Computing Block', '3rd Floor', 'classroom', 66, -16, 6, 12, true),
  ('AI-LAB-2', 'Computing Block', '2nd Floor', 'lab', 40, -14, 4, 15, true),
  ('ETC-104', 'Electronics Block', '1st Floor', 'classroom', 60, 18, 2, -6, true),
  ('ME-WS-1', 'Mechanical Block & Workshop', 'Ground', 'lab', 60, 20, 1, 10, true),
  ('CE-LAB-1', 'Civil Engineering Block', 'Ground', 'lab', 48, 20, 1, 22, true),
  ('LIB-MAIN', 'Central Library', 'Ground–2nd', 'library', 250, 0, 3, 2, true),
  ('AUD-MAIN', 'Campus Auditorium', 'Ground', 'auditorium', 600, 0, 3, 22, true),
  ('CANT-01', 'Campus Canteen', 'Ground', 'canteen', 180, -6, 1, 28, true),
  ('PARK-N', 'Main Parking Zone', 'Open', 'parking', 300, 16, 0, -24, true)
on conflict (room_code) do nothing;

-- Public welcome notice
insert into public.notices (title, body, category, is_public, is_pinned)
select
  'Welcome to CampusFlow — YCCE Smart Campus Portal',
  'CampusFlow brings together YCCE public information, interactive campus exploration, and role-based smart ERP modules. Administrators can publish official circulars, exam notices, and placement updates directly from the ERP.',
  'college_announcement',
  true,
  true
where not exists (
  select 1 from public.notices where title = 'Welcome to CampusFlow — YCCE Smart Campus Portal'
);
