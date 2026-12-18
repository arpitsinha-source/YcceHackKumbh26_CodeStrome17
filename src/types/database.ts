export type AppRole =
  | 'student'
  | 'parent'
  | 'faculty'
  | 'hod'
  | 'department_admin'
  | 'super_admin';

export type AttendanceStatus =
  | 'present'
  | 'absent'
  | 'late'
  | 'excused'
  | 'pending_verification'
  | 'rejected';

export type VerificationMethod =
  | 'face_gps'
  | 'qr_gps'
  | 'manual_faculty'
  | 'correction_approved';

export type WorkflowStatus =
  | 'draft'
  | 'pending'
  | 'under_review'
  | 'changes_requested'
  | 'approved'
  | 'rejected'
  | 'cancelled'
  | 'issued'
  | 'committed';

export type PaymentStatus =
  | 'pending'
  | 'initiated'
  | 'verified'
  | 'failed'
  | 'refund_requested'
  | 'refunded';

export type NoticeCategory =
  | 'college_announcement'
  | 'emergency'
  | 'timetable_change'
  | 'attendance_warning'
  | 'fee_reminder'
  | 'examination'
  | 'result_published'
  | 'faculty_leave'
  | 'placement'
  | 'assignment'
  | 'event';

export interface UserProfile {
  id: string;
  email: string;
  full_name: string;
  phone?: string | null;
  avatar_url?: string | null;
  role: AppRole;
  department_id?: string | null;
  department_code?: string;
  department_name?: string;
  is_active: boolean;
  email_verified: boolean;
  primary_provider: string;
  firebase_uid?: string | null;
  consent_face_biometric: boolean;
  consent_gps_location: boolean;
  consent_updated_at?: string | null;
  enrollment_no?: string;
  branch_code?: string;
  year_of_study?: number;
  division?: string;
  batch_code?: string;
  employee_code?: string;
  designation?: string;
  created_at: string;
}

export interface Department {
  id: string;
  code: string;
  name: string;
  description?: string;
  building_name?: string;
  contact_email?: string;
  is_active: boolean;
}

export interface Branch {
  id: string;
  department_id: string;
  code: string;
  name: string;
  program_level: 'B.Tech' | 'M.Tech' | 'MBA' | 'Ph.D.';
  duration_years: number;
  is_active: boolean;
}

export interface TimetableEntry {
  id: string;
  branch_code: string;
  year_of_study: number;
  division: string;
  batch_code: string;
  day_of_week: number; // 1=Mon .. 6=Sat
  start_time: string; // HH:MM
  end_time: string; // HH:MM
  subject_code: string;
  subject_name: string;
  lecture_type: 'theory' | 'lab' | 'tutorial' | 'project';
  faculty_id: string;
  faculty_name: string;
  room_code: string;
  building_name: string;
  substitute_faculty_id?: string | null;
  substitute_faculty_name?: string | null;
  status: 'active' | 'substituted' | 'rescheduled' | 'cancelled';
  change_reason?: string | null;
  version: number;
}

export interface AttendanceRecord {
  id: string;
  student_id: string;
  student_name: string;
  enrollment_no: string;
  subject_code: string;
  subject_name: string;
  attendance_date: string;
  status: AttendanceStatus;
  verification_method: VerificationMethod;
  gps_lat?: number | null;
  gps_lng?: number | null;
  gps_distance_m?: number | null;
  gps_verified: boolean;
  face_verified: boolean;
  face_liveness_status: string;
  rejection_reason?: string | null;
  is_late: boolean;
  marked_at: string;
  evidence_id?: string | null;
}

export interface AttendanceEvidenceItem {
  id: string;
  attendance_id: string;
  student_id: string;
  student_name: string;
  enrollment_no: string;
  subject_code: string;
  storage_path: string;
  preview_data_url?: string; // local preview only; never public URL
  captured_at: string;
  verification_status: 'pending' | 'verified' | 'rejected' | 'expired';
  reviewer_notes?: string | null;
  retention_until: string;
}

export interface AttendanceCorrectionRequest {
  id: string;
  attendance_id: string;
  student_name: string;
  enrollment_no: string;
  subject_code: string;
  attendance_date: string;
  requested_status: AttendanceStatus;
  reason: string;
  status: WorkflowStatus;
  review_notes?: string | null;
  created_at: string;
}

export interface LeaveRequest {
  id: string;
  faculty_id: string;
  faculty_name: string;
  department_code: string;
  leave_type: 'casual' | 'medical' | 'earned' | 'academic' | 'duty';
  start_date: string;
  end_date: string;
  total_days: number;
  reason: string;
  status: WorkflowStatus;
  hod_notes?: string | null;
  created_at: string;
}

export interface SubstituteCandidate {
  faculty_id: string;
  faculty_name: string;
  department_code: string;
  score: number;
  breakdown: {
    expertise: number;
    qualification: number;
    availability: number;
    workloadBalance: number;
    roomSuitability: number;
  };
  conflicts: string[];
}

export interface AiProposal {
  id: string;
  leave_request_id?: string | null;
  department_code: string;
  title: string;
  summary: string;
  proposed_changes: Array<{
    timetable_entry_id: string;
    day_of_week: number;
    time: string;
    subject_code: string;
    current_faculty: string;
    recommended_faculty: string;
    recommended_faculty_id: string;
    room_code: string;
    match_score: number;
  }>;
  conflicts: string[];
  status: WorkflowStatus;
  modification_request?: string | null;
  generated_by_model: string;
  created_at: string;
  committed_at?: string | null;
}

export interface AssignmentItem {
  id: string;
  subject_code: string;
  subject_name: string;
  branch_code: string;
  year_of_study: number;
  division: string;
  faculty_name: string;
  title: string;
  description: string;
  max_marks: number;
  due_at: string;
  created_at: string;
}

export interface SubmissionItem {
  id: string;
  assignment_id: string;
  student_id: string;
  student_name: string;
  enrollment_no: string;
  submission_text?: string;
  file_name?: string;
  submitted_at: string;
  status: 'submitted' | 'late' | 'graded' | 'resubmit_requested';
  marks?: number | null;
  feedback?: string | null;
}

export interface ResultRecord {
  id: string;
  student_id: string;
  student_name: string;
  enrollment_no: string;
  semester: number;
  subject_code: string;
  subject_name: string;
  credits: number;
  internal_marks: number;
  external_marks: number;
  total_marks: number;
  max_marks: number;
  grade: string;
  grade_points: number;
  is_backlog: boolean;
  is_published: boolean;
}

export interface FeeItem {
  id: string;
  student_id: string;
  student_name: string;
  enrollment_no: string;
  semester: number;
  title: string;
  breakdown: Array<{ label: string; amount: number }>;
  total_amount: number;
  paid_amount: number;
  due_date: string;
  status: PaymentStatus;
  receipt_no?: string | null;
  verification_code?: string | null;
  refund_status?: 'none' | 'requested' | 'processing' | 'completed' | 'rejected';
}

export interface CertificateRequest {
  id: string;
  student_id: string;
  student_name: string;
  enrollment_no: string;
  certificate_type: 'bonafide' | 'leaving' | 'character' | 'fee_clearance' | 'conduct';
  purpose: string;
  status: WorkflowStatus;
  verification_code?: string | null;
  approved_at?: string | null;
  issued_at?: string | null;
  rejection_reason?: string | null;
  created_at: string;
}

export interface NoticeItem {
  id: string;
  title: string;
  body: string;
  category: NoticeCategory;
  is_public: boolean;
  is_pinned: boolean;
  target_roles: AppRole[];
  target_department?: string | null;
  target_year?: number | null;
  target_division?: string | null;
  author_name: string;
  created_at: string;
}

export interface NotificationItem {
  id: string;
  recipient_profile_id: string;
  title: string;
  message: string;
  category: NoticeCategory;
  link_path?: string;
  is_read: boolean;
  created_at: string;
}

export interface PlacementDrive {
  id: string;
  company_name: string;
  role_title: string;
  package_details: string;
  eligibility_branches: string[];
  min_cgpa: number;
  max_backlogs: number;
  drive_date: string;
  description: string;
  status: 'upcoming' | 'open' | 'closed' | 'completed';
  is_sample: boolean;
}

export interface PlacementApplication {
  id: string;
  drive_id: string;
  company_name: string;
  role_title: string;
  student_id: string;
  student_name: string;
  resume_name?: string;
  status: 'applied' | 'shortlisted' | 'interview_scheduled' | 'selected' | 'rejected' | 'withdrawn';
  interview_at?: string | null;
  applied_at: string;
}

export interface AuditLogEntry {
  id: string;
  actor_name: string;
  actor_role: AppRole;
  action: string;
  entity_type: string;
  entity_id?: string;
  summary: string;
  created_at: string;
}

export interface CampusFacultyDirectoryItem {
  id: string;
  name: string;
  designation: string;
  department_code: string;
  qualifications: string[];
  specializations: string[];
  max_weekly_hours: number;
  isPlaceholder: boolean;
}
