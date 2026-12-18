import { createContext, useContext, useState, useCallback, useEffect, type ReactNode } from 'react';
import { getSupabaseClient } from '@/lib/supabase';
import { isSupabaseConfigured } from '@/config/env';
import { buildLeaveSchedulingProposal } from '@/lib/timetable';
import { safeId } from '@/lib/utils';
import { useAuth } from './AuthContext';
import {
  SANDBOX_APPLICATIONS,
  SANDBOX_ASSIGNMENTS,
  SANDBOX_ATTENDANCE,
  SANDBOX_AUDIT_LOGS,
  SANDBOX_CERTIFICATES,
  SANDBOX_CORRECTIONS,
  SANDBOX_DRIVES,
  SANDBOX_EVIDENCE,
  SANDBOX_FACULTY_POOL,
  SANDBOX_FEES,
  SANDBOX_LEAVES,
  SANDBOX_NOTICES,
  SANDBOX_NOTIFICATIONS,
  SANDBOX_PROPOSALS,
  SANDBOX_RESULTS,
  SANDBOX_SUBMISSIONS,
  SANDBOX_TIMETABLE,
} from '@/lib/sampleWorkspace';
import type {
  AiProposal,
  AssignmentItem,
  AttendanceCorrectionRequest,
  AttendanceEvidenceItem,
  AttendanceRecord,
  AttendanceStatus,
  AuditLogEntry,
  CampusFacultyDirectoryItem,
  CertificateRequest,
  FeeItem,
  LeaveRequest,
  NoticeItem,
  NotificationItem,
  PlacementApplication,
  PlacementDrive,
  ResultRecord,
  SubmissionItem,
  TimetableEntry,
  WorkflowStatus,
} from '@/types/database';

interface CampusDataContextValue {
  dataSource: 'supabase' | 'local_sandbox';
  attendanceThreshold: number;
  setAttendanceThreshold: (val: number) => void;
  facultyPool: CampusFacultyDirectoryItem[];
  timetable: TimetableEntry[];
  attendance: AttendanceRecord[];
  evidence: AttendanceEvidenceItem[];
  corrections: AttendanceCorrectionRequest[];
  leaves: LeaveRequest[];
  proposals: AiProposal[];
  assignments: AssignmentItem[];
  submissions: SubmissionItem[];
  results: ResultRecord[];
  fees: FeeItem[];
  certificates: CertificateRequest[];
  notices: NoticeItem[];
  notifications: NotificationItem[];
  drives: PlacementDrive[];
  applications: PlacementApplication[];
  auditLogs: AuditLogEntry[];
  toastMessage: string | null;
  notify: (msg: string) => void;

  // Workflows
  recordAttendance: (item: Omit<AttendanceRecord, 'id' | 'marked_at'>, evidence?: Omit<AttendanceEvidenceItem, 'id' | 'attendance_id' | 'captured_at' | 'retention_until'>) => void;
  reviewEvidence: (evidenceId: string, status: 'verified' | 'rejected', notes: string) => void;
  submitCorrectionRequest: (attendanceId: string, requestedStatus: AttendanceStatus, reason: string) => void;
  reviewCorrectionRequest: (id: string, decision: 'approved' | 'rejected', notes: string) => void;
  addTimetableEntry: (entry: Omit<TimetableEntry, 'id' | 'version'>) => void;
  updateTimetableEntry: (id: string, patch: Partial<TimetableEntry>) => void;
  submitLeaveRequest: (leave: Omit<LeaveRequest, 'id' | 'status' | 'created_at'>) => AiProposal;
  decideLeaveRequest: (leaveId: string, decision: 'approved' | 'rejected', notes: string) => void;
  updateProposalStatus: (proposalId: string, decision: WorkflowStatus, notes?: string) => void;
  commitProposal: (proposalId: string) => void;
  revertProposal: (proposalId: string) => void;
  createAssignment: (item: Omit<AssignmentItem, 'id' | 'created_at'>) => void;
  submitAssignment: (assignmentId: string, text: string, fileName?: string) => void;
  gradeSubmission: (submissionId: string, marks: number, feedback: string) => void;
  upsertResult: (rec: Omit<ResultRecord, 'id'>) => void;
  requestCertificate: (type: CertificateRequest['certificate_type'], purpose: string) => void;
  decideCertificate: (id: string, decision: 'issued' | 'rejected', reason?: string) => void;
  publishNotice: (item: Omit<NoticeItem, 'id' | 'created_at'>) => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  applyToDrive: (driveId: string, resumeName: string) => void;
  requestFeeRefund: (feeId: string) => void;
  logAudit: (action: string, entityType: string, summary: string, entityId?: string) => void;
}

const CampusDataContext = createContext<CampusDataContextValue | null>(null);

export function CampusDataProvider({ children }: { children: ReactNode }) {
  const { user, authMode } = useAuth();
  const [attendanceThreshold, setAttendanceThreshold] = useState(75);
  const [facultyPool] = useState<CampusFacultyDirectoryItem[]>(SANDBOX_FACULTY_POOL);
  const [timetable, setTimetable] = useState<TimetableEntry[]>(SANDBOX_TIMETABLE);
  const [attendance, setAttendance] = useState<AttendanceRecord[]>(SANDBOX_ATTENDANCE);
  const [evidence, setEvidence] = useState<AttendanceEvidenceItem[]>(SANDBOX_EVIDENCE);
  const [corrections, setCorrections] = useState<AttendanceCorrectionRequest[]>(SANDBOX_CORRECTIONS);
  const [leaves, setLeaves] = useState<LeaveRequest[]>(SANDBOX_LEAVES);
  const [proposals, setProposals] = useState<AiProposal[]>(() => [
    buildLeaveSchedulingProposal(SANDBOX_LEAVES[1], SANDBOX_TIMETABLE, SANDBOX_FACULTY_POOL),
  ]);
  const [assignments, setAssignments] = useState<AssignmentItem[]>(SANDBOX_ASSIGNMENTS);
  const [submissions, setSubmissions] = useState<SubmissionItem[]>(SANDBOX_SUBMISSIONS);
  const [results, setResults] = useState<ResultRecord[]>(SANDBOX_RESULTS);
  const [fees, setFees] = useState<FeeItem[]>(SANDBOX_FEES);
  const [certificates, setCertificates] = useState<CertificateRequest[]>(SANDBOX_CERTIFICATES);
  const [notices, setNotices] = useState<NoticeItem[]>(SANDBOX_NOTICES);
  const [notifications, setNotifications] = useState<NotificationItem[]>(SANDBOX_NOTIFICATIONS);
  const [drives] = useState<PlacementDrive[]>(SANDBOX_DRIVES);
  const [applications, setApplications] = useState<PlacementApplication[]>(SANDBOX_APPLICATIONS);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>(SANDBOX_AUDIT_LOGS);
  const [previousTimetableSnapshots, setPreviousTimetableSnapshots] = useState<Record<string, TimetableEntry[]>>({});
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const dataSource: 'supabase' | 'local_sandbox' =
    authMode === 'supabase' && isSupabaseConfigured ? 'supabase' : 'local_sandbox';

  const notify = useCallback((msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage((cur) => (cur === msg ? null : cur)), 3800);
  }, []);

  // Load live public notices / Realtime subscriptions when Supabase is configured
  useEffect(() => {
    const sb = getSupabaseClient();
    if (!sb || dataSource !== 'supabase') return;
    let active = true;
    const loadLive = async () => {
      const { data: liveNotices } = await sb
        .from('notices')
        .select('id, title, body, category, is_public, is_pinned, target_roles, created_at')
        .order('created_at', { ascending: false })
        .limit(50);
      if (active && liveNotices && liveNotices.length > 0) {
        setNotices(
          liveNotices.map((n) => ({
            ...n,
            author_name: 'Verified Campus Notice',
          })) as NoticeItem[]
        );
      }
    };
    void loadLive();

    const channel = sb
      .channel('campusflow-live-notices')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'notices' },
        () => {
          void loadLive();
        }
      )
      .subscribe();

    return () => {
      active = false;
      void sb.removeChannel(channel);
    };
  }, [dataSource]);

  const logAudit = useCallback(
    (action: string, entityType: string, summary: string, entityId?: string) => {
      const entry: AuditLogEntry = {
        id: safeId('aud'),
        actor_name: user?.full_name ?? 'System',
        actor_role: user?.role ?? 'student',
        action,
        entity_type: entityType,
        entity_id: entityId,
        summary,
        created_at: new Date().toISOString(),
      };
      setAuditLogs((prev) => [entry, ...prev]);
    },
    [user]
  );

  const pushNotification = useCallback(
    (title: string, message: string, category: NotificationItem['category'], link_path?: string) => {
      setNotifications((prev) => [
        {
          id: safeId('nf'),
          recipient_profile_id: user?.id ?? 'all',
          title,
          message,
          category,
          link_path,
          is_read: false,
          created_at: new Date().toISOString(),
        },
        ...prev,
      ]);
    },
    [user]
  );

  const recordAttendance: CampusDataContextValue['recordAttendance'] = (item, ev) => {
    const id = safeId('att');
    const newRec: AttendanceRecord = {
      ...item,
      id,
      marked_at: new Date().toISOString(),
    };
    setAttendance((prev) => [newRec, ...prev]);
    if (ev) {
      const retention = new Date();
      retention.setDate(retention.getDate() + 90);
      setEvidence((prev) => [
        {
          ...ev,
          id: safeId('ev'),
          attendance_id: id,
          captured_at: new Date().toISOString(),
          retention_until: retention.toISOString(),
        },
        ...prev,
      ]);
    }
    logAudit(
      'attendance_recorded',
      'attendance',
      `${item.subject_code}: ${item.status} via ${item.verification_method} (GPS verified: ${item.gps_verified})`,
      id
    );
    notify(`Attendance recorded: ${item.subject_code} (${item.status.replace('_', ' ')})`);
  };

  const reviewEvidence: CampusDataContextValue['reviewEvidence'] = (evidenceId, status, notes) => {
    setEvidence((prev) =>
      prev.map((e) => (e.id === evidenceId ? { ...e, verification_status: status, reviewer_notes: notes } : e))
    );
    const ev = evidence.find((e) => e.id === evidenceId);
    if (ev) {
      setAttendance((prev) =>
        prev.map((a) =>
          a.id === ev.attendance_id
            ? { ...a, status: status === 'verified' ? 'present' : 'rejected', rejection_reason: status === 'rejected' ? notes : null }
            : a
        )
      );
    }
    logAudit('evidence_reviewed', 'attendance_evidence', `Evidence ${evidenceId} marked ${status}: ${notes}`, evidenceId);
    notify(`Evidence marked as ${status}`);
  };

  const submitCorrectionRequest: CampusDataContextValue['submitCorrectionRequest'] = (
    attendanceId,
    requestedStatus,
    reason
  ) => {
    const rec = attendance.find((a) => a.id === attendanceId);
    if (!rec) return;
    const item: AttendanceCorrectionRequest = {
      id: safeId('corr'),
      attendance_id: attendanceId,
      student_name: rec.student_name,
      enrollment_no: rec.enrollment_no,
      subject_code: rec.subject_code,
      attendance_date: rec.attendance_date,
      requested_status: requestedStatus,
      reason,
      status: 'pending',
      created_at: new Date().toISOString(),
    };
    setCorrections((prev) => [item, ...prev]);
    logAudit('correction_requested', 'attendance_correction', `${rec.subject_code} on ${rec.attendance_date}`, item.id);
    notify('Attendance correction request submitted for faculty review.');
  };

  const reviewCorrectionRequest: CampusDataContextValue['reviewCorrectionRequest'] = (
    id,
    decision,
    notes
  ) => {
    const req = corrections.find((c) => c.id === id);
    setCorrections((prev) =>
      prev.map((c) => (c.id === id ? { ...c, status: decision, review_notes: notes } : c))
    );
    if (req && decision === 'approved') {
      setAttendance((prev) =>
        prev.map((a) =>
          a.id === req.attendance_id
            ? { ...a, status: req.requested_status, verification_method: 'correction_approved' }
            : a
        )
      );
    }
    logAudit('correction_reviewed', 'attendance_correction', `Request ${id} ${decision}`, id);
    notify(`Correction request ${decision}.`);
  };

  const addTimetableEntry: CampusDataContextValue['addTimetableEntry'] = (entry) => {
    const created: TimetableEntry = { ...entry, id: safeId('tt'), version: 1 };
    setTimetable((prev) => [...prev, created]);
    logAudit('timetable_added', 'timetable', `Added ${entry.subject_code} (${entry.start_time}–${entry.end_time})`, created.id);
    pushNotification('Timetable Updated', `${entry.subject_code} scheduled in ${entry.room_code} (${entry.start_time}–${entry.end_time}).`, 'timetable_change', '/erp/timetable');
    notify('Timetable slot added.');
  };

  const updateTimetableEntry: CampusDataContextValue['updateTimetableEntry'] = (id, patch) => {
    setTimetable((prev) => prev.map((e) => (e.id === id ? { ...e, ...patch, version: e.version + 1 } : e)));
    logAudit('timetable_updated', 'timetable', `Updated timetable entry ${id}`, id);
    notify('Timetable entry updated.');
  };

  const submitLeaveRequest: CampusDataContextValue['submitLeaveRequest'] = (leave) => {
    const created: LeaveRequest = {
      ...leave,
      id: safeId('lv'),
      status: 'pending',
      created_at: new Date().toISOString(),
    };
    setLeaves((prev) => [created, ...prev]);
    const proposal = buildLeaveSchedulingProposal(created, timetable, facultyPool);
    setProposals((prev) => [proposal, ...prev]);
    logAudit(
      'leave_submitted',
      'leave_requests',
      `${leave.faculty_name} requested ${leave.total_days} day(s) ${leave.leave_type} leave; proposal generated.`,
      created.id
    );
    pushNotification(
      'Faculty Leave Submitted',
      `${leave.faculty_name} (${leave.total_days} day(s)) — ${leave.total_days > 7 ? 'AI timetable proposal' : 'substitute ranking'} ready for HOD review.`,
      'faculty_leave',
      '/erp/leave-ai'
    );
    notify(
      leave.total_days > 7
        ? 'Long leave (>7 days) submitted. AI timetable proposal awaiting HOD approval.'
        : 'Short leave submitted. Substitute recommendations awaiting HOD approval.'
    );
    return proposal;
  };

  const decideLeaveRequest: CampusDataContextValue['decideLeaveRequest'] = (leaveId, decision, notes) => {
    setLeaves((prev) => prev.map((l) => (l.id === leaveId ? { ...l, status: decision, hod_notes: notes } : l)));
    logAudit('leave_decided', 'leave_requests', `Leave ${leaveId} ${decision}: ${notes}`, leaveId);
    notify(`Leave request ${decision}.`);
  };

  const updateProposalStatus: CampusDataContextValue['updateProposalStatus'] = (proposalId, decision, notes) => {
    setProposals((prev) =>
      prev.map((p) =>
        p.id === proposalId ? { ...p, status: decision, modification_request: notes ?? p.modification_request } : p
      )
    );
    logAudit('proposal_status_updated', 'ai_scheduling_proposals', `Proposal ${proposalId} -> ${decision}`, proposalId);
    notify(`Proposal status updated to ${decision.replace('_', ' ')}.`);
  };

  const commitProposal: CampusDataContextValue['commitProposal'] = (proposalId) => {
    const prop = proposals.find((p) => p.id === proposalId);
    if (!prop) return;
    setPreviousTimetableSnapshots((prev) => ({ ...prev, [proposalId]: timetable }));
    setTimetable((prev) =>
      prev.map((entry) => {
        const ch = prop.proposed_changes.find((c) => c.timetable_entry_id === entry.id);
        if (!ch || !ch.recommended_faculty_id) return entry;
        return {
          ...entry,
          substitute_faculty_id: ch.recommended_faculty_id,
          substitute_faculty_name: ch.recommended_faculty,
          status: 'substituted',
          change_reason: `Committed from approved AI proposal ${prop.id}`,
          version: entry.version + 1,
        };
      })
    );
    setProposals((prev) =>
      prev.map((p) =>
        p.id === proposalId ? { ...p, status: 'committed', committed_at: new Date().toISOString() } : p
      )
    );
    if (prop.leave_request_id) {
      setLeaves((prev) => prev.map((l) => (l.id === prop.leave_request_id ? { ...l, status: 'approved' } : l)));
    }
    logAudit('ai_proposal_committed', 'ai_scheduling_proposals', `Committed ${prop.proposed_changes.length} timetable change(s) with HOD approval.`, proposalId);
    pushNotification('Live Timetable Changed', `Approved substitute/timetable updates (${prop.proposed_changes.length} slot(s)) are now active.`, 'timetable_change', '/erp/timetable');
    notify('Proposal committed to live timetable (auditable & reversible).');
  };

  const revertProposal: CampusDataContextValue['revertProposal'] = (proposalId) => {
    const snap = previousTimetableSnapshots[proposalId];
    if (!snap) {
      notify('No previous snapshot found to revert.');
      return;
    }
    setTimetable(snap);
    setProposals((prev) => prev.map((p) => (p.id === proposalId ? { ...p, status: 'pending', committed_at: null } : p)));
    logAudit('ai_proposal_reverted', 'ai_scheduling_proposals', `Reverted timetable changes from proposal ${proposalId}.`, proposalId);
    notify('Timetable successfully reverted to pre-proposal state.');
  };

  const createAssignment: CampusDataContextValue['createAssignment'] = (item) => {
    const created: AssignmentItem = { ...item, id: safeId('asg'), created_at: new Date().toISOString() };
    setAssignments((prev) => [created, ...prev]);
    pushNotification('New Assignment Posted', `${item.subject_code}: ${item.title}`, 'assignment', '/erp/assignments');
    logAudit('assignment_created', 'assignments', `Created ${item.subject_code}: ${item.title}`, created.id);
    notify('Assignment published & students notified.');
  };

  const submitAssignment: CampusDataContextValue['submitAssignment'] = (assignmentId, text, fileName) => {
    if (!user) return;
    const item: SubmissionItem = {
      id: safeId('sub'),
      assignment_id: assignmentId,
      student_id: user.id,
      student_name: user.full_name,
      enrollment_no: user.enrollment_no ?? 'N/A',
      submission_text: text,
      file_name: fileName,
      submitted_at: new Date().toISOString(),
      status: 'submitted',
    };
    setSubmissions((prev) => [item, ...prev.filter((s) => !(s.assignment_id === assignmentId && s.student_id === user.id))]);
    logAudit('assignment_submitted', 'submissions', `Submitted assignment ${assignmentId}`, item.id);
    notify('Assignment submission recorded.');
  };

  const gradeSubmission: CampusDataContextValue['gradeSubmission'] = (submissionId, marks, feedback) => {
    setSubmissions((prev) =>
      prev.map((s) => (s.id === submissionId ? { ...s, marks, feedback, status: 'graded' } : s))
    );
    logAudit('submission_graded', 'submissions', `Graded submission ${submissionId}: ${marks} marks`, submissionId);
    notify('Submission graded and feedback saved.');
  };

  const upsertResult: CampusDataContextValue['upsertResult'] = (rec) => {
    const created: ResultRecord = { ...rec, id: safeId('res') };
    setResults((prev) => [created, ...prev]);
    if (rec.is_published) {
      pushNotification('Result Published', `${rec.subject_code} (Sem ${rec.semester}) published: Grade ${rec.grade}`, 'result_published', '/erp/results');
    }
    logAudit('result_saved', 'results', `Saved ${rec.subject_code} marks for ${rec.enrollment_no} (published: ${rec.is_published})`, created.id);
    notify(rec.is_published ? 'Result published & student notified.' : 'Draft result saved.');
  };

  const requestCertificate: CampusDataContextValue['requestCertificate'] = (type, purpose) => {
    if (!user) return;
    const req: CertificateRequest = {
      id: safeId('cert'),
      student_id: user.id,
      student_name: user.full_name,
      enrollment_no: user.enrollment_no ?? 'N/A',
      certificate_type: type,
      purpose,
      status: 'pending',
      created_at: new Date().toISOString(),
    };
    setCertificates((prev) => [req, ...prev]);
    logAudit('certificate_requested', 'certificates', `Requested ${type} certificate`, req.id);
    notify('Certificate request submitted for authorized approval.');
  };

  const decideCertificate: CampusDataContextValue['decideCertificate'] = (id, decision, reason) => {
    const code = decision === 'issued' ? `YCCE-CERT-${Math.random().toString(36).slice(2, 10).toUpperCase()}` : null;
    setCertificates((prev) =>
      prev.map((c) =>
        c.id === id
          ? {
              ...c,
              status: decision,
              verification_code: code,
              approved_at: decision === 'issued' ? new Date().toISOString() : null,
              issued_at: decision === 'issued' ? new Date().toISOString() : null,
              rejection_reason: reason ?? null,
            }
          : c
      )
    );
    logAudit('certificate_decided', 'certificates', `Certificate ${id} ${decision}${code ? ` (${code})` : ''}`, id);
    notify(decision === 'issued' ? 'Certificate approved & QR verification code generated.' : 'Certificate request rejected.');
  };

  const publishNotice: CampusDataContextValue['publishNotice'] = (item) => {
    const created: NoticeItem = { ...item, id: safeId('nt'), created_at: new Date().toISOString() };
    setNotices((prev) => [created, ...prev]);
    pushNotification(item.title, item.body.slice(0, 120), item.category, '/erp/notices');
    logAudit('notice_published', 'notices', `Published notice: ${item.title}`, created.id);
    notify('Notice published.');
  };

  const markNotificationRead = (id: string) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, is_read: true } : n)));
  };

  const markAllNotificationsRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
  };

  const applyToDrive = (driveId: string, resumeName: string) => {
    const drv = drives.find((d) => d.id === driveId);
    if (!drv || !user) return;
    const app: PlacementApplication = {
      id: safeId('app'),
      drive_id: driveId,
      company_name: drv.company_name,
      role_title: drv.role_title,
      student_id: user.id,
      student_name: user.full_name,
      resume_name: resumeName,
      status: 'applied',
      applied_at: new Date().toISOString(),
    };
    setApplications((prev) => [app, ...prev.filter((a) => !(a.drive_id === driveId && a.student_id === user.id))]);
    logAudit('placement_applied', 'placement_records', `Applied to ${drv.company_name} (${drv.role_title})`, app.id);
    notify(`Application submitted for ${drv.role_title}.`);
  };

  const requestFeeRefund = (feeId: string) => {
    setFees((prev) => prev.map((f) => (f.id === feeId ? { ...f, refund_status: 'requested' } : f)));
    logAudit('fee_refund_requested', 'fees', `Refund requested for fee ${feeId}`, feeId);
    notify('Refund request submitted for accounts review.');
  };

  return (
    <CampusDataContext.Provider
      value={{
        dataSource,
        attendanceThreshold,
        setAttendanceThreshold,
        facultyPool,
        timetable,
        attendance,
        evidence,
        corrections,
        leaves,
        proposals,
        assignments,
        submissions,
        results,
        fees,
        certificates,
        notices,
        notifications,
        drives,
        applications,
        auditLogs,
        toastMessage,
        notify,
        recordAttendance,
        reviewEvidence,
        submitCorrectionRequest,
        reviewCorrectionRequest,
        addTimetableEntry,
        updateTimetableEntry,
        submitLeaveRequest,
        decideLeaveRequest,
        updateProposalStatus,
        commitProposal,
        revertProposal,
        createAssignment,
        submitAssignment,
        gradeSubmission,
        upsertResult,
        requestCertificate,
        decideCertificate,
        publishNotice,
        markNotificationRead,
        markAllNotificationsRead,
        applyToDrive,
        requestFeeRefund,
        logAudit,
      }}
    >
      {children}
    </CampusDataContext.Provider>
  );
}

export function useCampusData() {
  const ctx = useContext(CampusDataContext);
  if (!ctx) throw new Error('useCampusData must be used inside CampusDataProvider');
  return ctx;
}
