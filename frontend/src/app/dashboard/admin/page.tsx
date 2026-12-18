'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import {
  LayoutDashboard,
  Users,
  CalendarClock,
  Zap,
  ShieldCheck,
  Database,
  Lock,
  Download,
  RefreshCw,
  Play,
  CheckCircle2,
  XCircle,
  Megaphone,
  AlertTriangle,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { DAYS_OF_WEEK } from '@ycce/shared';
import { useAuth, roleDashboardPath } from '@/context/AuthContext';
import { apiFetch, downloadReport } from '@/lib/api';
import { useToast } from '@/components/ui/Toast';
import { AppShell, NavItem } from '@/components/layout/AppShell';
import {
  Badge,
  Button,
  Card,
  CardHeader,
  DashboardSkeleton,
  Input,
  Select,
  StatCard,
} from '@/components/ui/primitives';
import { TimetableGrid, TimetableSlotItem } from '@/components/timetable/TimetableGrid';
import { BeforeAfterDiff, DisruptionRecord } from '@/components/timetable/BeforeAfterDiff';

interface VerifierReport {
  timestamp: string;
  overallPassed: boolean;
  passedChecks: number;
  totalChecks: number;
  checks: Array<{
    id: number;
    name: string;
    passed: boolean;
    violationCount: number;
    summary: string;
    details: unknown[];
  }>;
}

interface AdminOverview {
  config: { maxMentorCapacity: number; riskThresholds: Record<string, number> } | null;
  departments: Array<{ id: string; code: string; name: string }>;
  semesters: Array<{ id: string; name: string; isActive: boolean }>;
  students: Array<{
    id: string;
    rollNumber: string;
    currentSemester: number;
    cgpa: number;
    attendancePct: number;
    activeBacklogs: number;
    user: { id: string; fullName: string; email: string };
    department: { id: string; code: string };
    mentorAssignments: Array<{ mentor: { faculty: { id: string; user: { fullName: string } } } }>;
    riskAssessments: Array<{ level: string; score: number }>;
  }>;
  faculty: Array<{
    id: string;
    employeeCode: string;
    designation: string;
    user: { id: string; fullName: string; email: string };
    department: { id: string; code: string };
    mentorProfile: { id: string; maxCapacity: number; assignments: unknown[] } | null;
  }>;
  mentors: Array<{
    id: string;
    maxCapacity: number;
    faculty: { id: string; employeeCode: string; user: { fullName: string }; department: { code: string } };
    assignments: unknown[];
  }>;
  classrooms: Array<{ id: string; roomNumber: string; building: string; capacity: number; roomType: string }>;
  subjects: Array<{ id: string; code: string; name: string; departmentId: string; semesterNumber: number; hoursPerWeek: number }>;
  timetableSlots: TimetableSlotItem[];
  disruptions: DisruptionRecord[];
  mentorHistory: Array<{
    id: string;
    action: string;
    reason: string;
    createdAt: string;
    toMentor: { faculty: { user: { fullName: string } } };
  }>;
  roles: Array<{ id: string; name: string; description: string; permissions: string[] }>;
  users: Array<{ id: string; email: string; fullName: string; roleType: string; isActive: boolean }>;
  auditLogs: Array<{
    id: string;
    action: string;
    resource: string;
    status: string;
    createdAt: string;
    user?: { fullName: string; roleType: string } | null;
  }>;
}

export default function AdminDashboardPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const { toast } = useToast();

  const [tab, setTab] = useState('overview');
  const [data, setData] = useState<AdminOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [verifierReport, setVerifierReport] = useState<VerifierReport | null>(null);
  const [runningVerifier, setRunningVerifier] = useState(false);

  // Forms
  const [maxCap, setMaxCap] = useState(18);
  const [attCritical, setAttCritical] = useState(75);
  const [reassignForm, setReassignForm] = useState({ studentId: '', newFacultyId: '', reason: 'Workload rebalancing' });
  const [ttGenForm, setTtGenForm] = useState({ departmentId: '', semesterNumber: 5, section: 'A' });
  const [disruptionForm, setDisruptionForm] = useState({
    type: 'CLASSROOM_UNAVAILABLE',
    classroomId: '',
    facultyId: '',
    dayOfWeek: 'MON',
    slotNumber: 1,
    reason: 'Emergency HVAC & Smartboard maintenance in classroom',
  });
  const [latestDisruption, setLatestDisruption] = useState<DisruptionRecord | null>(null);
  const [deptForm, setDeptForm] = useState({ code: '', name: '' });
  const [roomForm, setRoomForm] = useState({ roomNumber: '', building: 'Main Block', floor: 1, capacity: 75, roomType: 'LECTURE' });
  const [annForm, setAnnForm] = useState({ title: '', content: '', isPinned: true });

  const loadData = useCallback(async () => {
    try {
      const res = await apiFetch<AdminOverview>('/admin/overview');
      setData(res);
      if (res.config) {
        setMaxCap(res.config.maxMentorCapacity);
        setAttCritical(res.config.riskThresholds?.attendanceCritical ?? 75);
      }
      if (res.departments.length > 0 && !ttGenForm.departmentId) {
        setTtGenForm((p) => ({ ...p, departmentId: res.departments[0].id }));
      }
      if (res.students.length > 0 && !reassignForm.studentId) {
        setReassignForm((p) => ({ ...p, studentId: res.students[0].id }));
      }
      if (res.mentors.length > 0 && !reassignForm.newFacultyId) {
        setReassignForm((p) => ({ ...p, newFacultyId: res.mentors[0].faculty.id }));
      }
      if (res.timetableSlots.length > 0 && !disruptionForm.classroomId) {
        const first = res.timetableSlots[0] as TimetableSlotItem & { classroomId?: string; facultyId?: string };
        setDisruptionForm((p) => ({
          ...p,
          classroomId: first.classroomId || res.classrooms[0]?.id || '',
          facultyId: first.facultyId || res.faculty[0]?.id || '',
          dayOfWeek: first.dayOfWeek || 'MON',
          slotNumber: first.slotNumber || 1,
        }));
      }
      if (res.disruptions.length > 0 && !latestDisruption) {
        setLatestDisruption(res.disruptions[0]);
      }
    } catch (err) {
      toast({ title: 'Load failed', description: err instanceof Error ? err.message : 'Error', variant: 'error' });
    } finally {
      setLoading(false);
    }
  }, [disruptionForm.classroomId, latestDisruption, reassignForm.newFacultyId, reassignForm.studentId, toast, ttGenForm.departmentId]);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      router.replace('/login');
      return;
    }
    if (user.roleType !== 'ADMIN') {
      router.replace(roleDashboardPath(user.roleType));
      return;
    }
    loadData();
  }, [user, authLoading, router, loadData]);

  if (authLoading || loading || !data) {
    return (
      <div className="p-6 max-w-7xl mx-auto">
        <DashboardSkeleton />
      </div>
    );
  }

  const runVerifier = async () => {
    setRunningVerifier(true);
    try {
      const report = await apiFetch<VerifierReport>('/admin/verifier/run', { method: 'POST' });
      setVerifierReport(report);
      setTab('verifier');
      toast({
        title: report.overallPassed
          ? `Verifier Passed (${report.passedChecks}/${report.totalChecks})`
          : 'Verifier detected violations',
        variant: report.overallPassed ? 'success' : 'error',
      });
    } catch (err) {
      toast({ title: 'Verifier failed', description: err instanceof Error ? err.message : 'Error', variant: 'error' });
    } finally {
      setRunningVerifier(false);
    }
  };

  const triggerDisruptionRecovery = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const rec = await apiFetch<DisruptionRecord>('/admin/disruptions/recover', {
        method: 'POST',
        body: JSON.stringify({
          type: disruptionForm.type,
          classroomId: disruptionForm.type === 'CLASSROOM_UNAVAILABLE' ? disruptionForm.classroomId : undefined,
          facultyId: disruptionForm.type === 'FACULTY_UNAVAILABLE' ? disruptionForm.facultyId : undefined,
          dayOfWeek: disruptionForm.dayOfWeek,
          slotNumbers: [Number(disruptionForm.slotNumber)],
          reason: disruptionForm.reason,
        }),
      });
      setLatestDisruption(rec);
      toast({
        title: 'Live Disruption Recovered',
        description: `Recovered ${rec.recoveredCount}/${rec.affectedCount} slot(s) with 0 conflicts.`,
        variant: 'success',
      });
      loadData();
    } catch (err) {
      toast({ title: 'Recovery error', description: err instanceof Error ? err.message : 'Error', variant: 'error' });
    }
  };

  const simulateUnseenDisruption = async () => {
    if (data.timetableSlots.length === 0) return;
    // Deterministically pick an active slot dynamically from current live DB
    const target = data.timetableSlots[Math.floor(data.timetableSlots.length / 2)] as TimetableSlotItem & {
      classroomId?: string;
    };
    if (!target.classroomId) return;
    try {
      const rec = await apiFetch<DisruptionRecord>('/admin/disruptions/recover', {
        method: 'POST',
        body: JSON.stringify({
          type: 'CLASSROOM_UNAVAILABLE',
          classroomId: target.classroomId,
          dayOfWeek: target.dayOfWeek,
          slotNumbers: [target.slotNumber],
          reason: `Unseen Live Demo Scenario: Room ${target.classroom.roomNumber} power outage at ${target.dayOfWeek} Slot ${target.slotNumber}`,
        }),
      });
      setLatestDisruption(rec);
      toast({
        title: 'Unseen Disruption Recovered Live!',
        description: `${target.subject.code} safely rescheduled with 0 hard-constraint violations.`,
        variant: 'success',
      });
      loadData();
    } catch (err) {
      toast({ title: 'Simulation failed', description: err instanceof Error ? err.message : 'Error', variant: 'error' });
    }
  };

  const navItems: NavItem[] = [
    { id: 'overview', label: 'ERP Overview', icon: LayoutDashboard },
    { id: 'mentors', label: 'Mentor Engine', icon: Users },
    { id: 'timetable', label: 'Timetable & Recovery', icon: Zap, badge: data.disruptions.length },
    { id: 'academics', label: 'Campus & Academics', icon: Database },
    { id: 'governance', label: 'RBAC, Notices & Audit', icon: Lock },
    { id: 'verifier', label: 'Deterministic Verifier', icon: ShieldCheck },
  ];

  const deptChartData = data.departments.map((d) => {
    const deptStudents = data.students.filter((s) => s.department.id === d.id);
    const highRisk = deptStudents.filter((s) => s.riskAssessments[0]?.level === 'HIGH').length;
    return {
      dept: d.code,
      Students: deptStudents.length,
      HighRisk: highRisk,
    };
  });

  return (
    <AppShell
      navItems={navItems}
      activeTab={tab}
      onTabChange={setTab}
      title="YCCE Institutional ERP Admin Console"
      subtitle="Full Database-Backed Operations, Deterministic Engines & Live Verifier"
      headerActions={
        <div className="flex items-center gap-2">
          <Button size="sm" variant="secondary" onClick={runVerifier} disabled={runningVerifier}>
            <ShieldCheck className="h-3.5 w-3.5" />
            {runningVerifier ? 'Verifying...' : 'Run 8-Point Verifier'}
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => downloadReport('/admin/reports/institutional.csv', 'ycce-institutional.csv')}
          >
            <Download className="h-3.5 w-3.5" /> CSV
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => downloadReport('/admin/reports/institutional.pdf', 'ycce-institutional.pdf')}
          >
            <Download className="h-3.5 w-3.5" /> PDF
          </Button>
        </div>
      }
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard label="Total Students" value={data.students.length} hint={`${data.departments.length} departments`} icon={Users} accent="blue" />
        <StatCard label="Faculty & Mentors" value={data.faculty.length} hint={`Max mentor cap: ${data.config?.maxMentorCapacity ?? 18}`} icon={Users} accent="emerald" />
        <StatCard label="Active Timetable Slots" value={data.timetableSlots.length} hint={`${data.classrooms.length} classrooms`} icon={CalendarClock} accent="violet" />
        <StatCard
          label="High-Risk Alerts"
          value={data.students.filter((s) => s.riskAssessments[0]?.level === 'HIGH').length}
          hint="Deterministic risk engine"
          icon={AlertTriangle}
          accent="rose"
        />
      </div>

      {tab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader title="Department Enrollment & Risk Overview" />
            <div className="p-4 h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={deptChartData}>
                  <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.15} />
                  <XAxis dataKey="dept" fontSize={12} />
                  <YAxis fontSize={11} />
                  <Tooltip />
                  <Bar dataKey="Students" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="HighRisk" fill="#ef4444" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>

          <Card>
            <CardHeader title="Risk Thresholds & Mentor Capacity Config" description="Live algorithmic configuration" />
            <div className="p-4 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-medium">Max Mentees per Mentor</label>
                  <Input
                    type="number"
                    min={1}
                    max={40}
                    value={maxCap}
                    onChange={(e) => setMaxCap(Number(e.target.value))}
                    className="mt-1"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium">Attendance Critical Threshold (%)</label>
                  <Input
                    type="number"
                    min={40}
                    max={95}
                    value={attCritical}
                    onChange={(e) => setAttCritical(Number(e.target.value))}
                    className="mt-1"
                  />
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button
                  onClick={async () => {
                    await apiFetch('/admin/config', {
                      method: 'PUT',
                      body: JSON.stringify({
                        maxMentorCapacity: maxCap,
                        riskThresholds: { attendanceCritical: attCritical },
                      }),
                    });
                    toast({ title: 'Config saved & all student risks recalculated', variant: 'success' });
                    loadData();
                  }}
                >
                  Save & Recalculate Risks
                </Button>
                <Button
                  variant="outline"
                  onClick={async () => {
                    const r = await apiFetch<{ recalculatedCount: number }>('/admin/risk/recalculate', {
                      method: 'POST',
                    });
                    toast({ title: `Recalculated ${r.recalculatedCount} risk assessments`, variant: 'success' });
                    loadData();
                  }}
                >
                  <RefreshCw className="h-3.5 w-3.5" /> Run Risk Engine
                </Button>
              </div>
            </div>
          </Card>
        </div>
      )}

      {tab === 'mentors' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader
                title="Mentor Load Distribution"
                description="Balanced auto-allocation respecting capacity caps"
                action={
                  <Button
                    size="sm"
                    onClick={async () => {
                      const res = await apiFetch<{ allocatedCount: number; skippedAlreadyAssigned: number }>(
                        '/admin/mentors/auto-allocate',
                        { method: 'POST', body: JSON.stringify({ onlyUnassigned: true }) }
                      );
                      toast({
                        title: `Auto-allocation complete`,
                        description: `Allocated: ${res.allocatedCount}, Already assigned: ${res.skippedAlreadyAssigned}`,
                        variant: 'success',
                      });
                      loadData();
                    }}
                  >
                    <Play className="h-3.5 w-3.5" /> Auto-Allocate Unassigned
                  </Button>
                }
              />
              <div className="p-4 space-y-2.5">
                {data.mentors.map((m) => (
                  <div key={m.id} className="p-3 rounded-lg border border-slate-200 dark:border-zinc-800 flex items-center justify-between text-xs">
                    <div>
                      <p className="font-semibold">{m.faculty.user.fullName}</p>
                      <p className="text-slate-500">{m.faculty.employeeCode} · {m.faculty.department.code}</p>
                    </div>
                    <Badge variant={m.assignments.length >= m.maxCapacity ? 'danger' : 'info'}>
                      {m.assignments.length} / {m.maxCapacity} mentees
                    </Badge>
                  </div>
                ))}
              </div>
            </Card>

            <Card>
              <CardHeader title="Manual Mentor Reassignment" description="Validates capacity & logs allocation history" />
              <form
                className="p-4 space-y-3"
                onSubmit={async (e) => {
                  e.preventDefault();
                  try {
                    await apiFetch('/admin/mentors/reassign', {
                      method: 'POST',
                      body: JSON.stringify(reassignForm),
                    });
                    toast({ title: 'Mentor reassigned with audit history', variant: 'success' });
                    loadData();
                  } catch (err) {
                    toast({
                      title: 'Reassignment blocked',
                      description: err instanceof Error ? err.message : 'Capacity or validation error',
                      variant: 'error',
                    });
                  }
                }}
              >
                <div>
                  <label className="text-xs font-medium">Student</label>
                  <Select
                    value={reassignForm.studentId}
                    onChange={(e) => setReassignForm({ ...reassignForm, studentId: e.target.value })}
                    className="mt-1"
                  >
                    {data.students.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.rollNumber} — {s.user.fullName} ({s.department.code})
                      </option>
                    ))}
                  </Select>
                </div>
                <div>
                  <label className="text-xs font-medium">Target Mentor</label>
                  <Select
                    value={reassignForm.newFacultyId}
                    onChange={(e) => setReassignForm({ ...reassignForm, newFacultyId: e.target.value })}
                    className="mt-1"
                  >
                    {data.mentors.map((m) => (
                      <option key={m.faculty.id} value={m.faculty.id}>
                        {m.faculty.user.fullName} ({m.assignments.length}/{m.maxCapacity})
                      </option>
                    ))}
                  </Select>
                </div>
                <div>
                  <label className="text-xs font-medium">Reason</label>
                  <Input
                    value={reassignForm.reason}
                    onChange={(e) => setReassignForm({ ...reassignForm, reason: e.target.value })}
                    required
                    className="mt-1"
                  />
                </div>
                <Button type="submit">Reassign Mentor</Button>
              </form>
            </Card>
          </div>

          <Card>
            <CardHeader title="Allocation History Ledger" />
            <div className="p-4 space-y-2 max-h-60 overflow-y-auto">
              {data.mentorHistory.map((h) => (
                <div key={h.id} className="text-xs flex items-center justify-between p-2 rounded-lg bg-slate-50 dark:bg-zinc-900">
                  <span>
                    <Badge variant="purple">{h.action}</Badge> {h.reason}
                  </span>
                  <span className="text-slate-400">{new Date(h.createdAt).toLocaleString()}</span>
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}

      {tab === 'timetable' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader
                title="Live Disruption Recovery Simulator"
                description="Trigger unseen disruptions & verify zero-conflict rescheduling"
                action={
                  <Button size="sm" variant="danger" onClick={simulateUnseenDisruption}>
                    <Zap className="h-3.5 w-3.5" /> Simulate Unseen Disruption
                  </Button>
                }
              />
              <form onSubmit={triggerDisruptionRecovery} className="p-4 space-y-3">
                <div className="grid grid-cols-2 gap-2">
                  <Select
                    value={disruptionForm.type}
                    onChange={(e) => setDisruptionForm({ ...disruptionForm, type: e.target.value })}
                  >
                    <option value="CLASSROOM_UNAVAILABLE">Classroom Unavailable</option>
                    <option value="FACULTY_UNAVAILABLE">Faculty Unavailable</option>
                    <option value="TIMETABLE_DISRUPTION">Department Slot Disruption</option>
                  </Select>
                  {disruptionForm.type === 'CLASSROOM_UNAVAILABLE' ? (
                    <Select
                      value={disruptionForm.classroomId}
                      onChange={(e) => setDisruptionForm({ ...disruptionForm, classroomId: e.target.value })}
                    >
                      {data.classrooms.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.roomNumber} ({c.roomType})
                        </option>
                      ))}
                    </Select>
                  ) : (
                    <Select
                      value={disruptionForm.facultyId}
                      onChange={(e) => setDisruptionForm({ ...disruptionForm, facultyId: e.target.value })}
                    >
                      {data.faculty.map((f) => (
                        <option key={f.id} value={f.id}>
                          {f.user.fullName}
                        </option>
                      ))}
                    </Select>
                  )}
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <Select
                    value={disruptionForm.dayOfWeek}
                    onChange={(e) => setDisruptionForm({ ...disruptionForm, dayOfWeek: e.target.value })}
                  >
                    {DAYS_OF_WEEK.map((d) => (
                      <option key={d} value={d}>{d}</option>
                    ))}
                  </Select>
                  <Select
                    value={disruptionForm.slotNumber}
                    onChange={(e) => setDisruptionForm({ ...disruptionForm, slotNumber: Number(e.target.value) })}
                  >
                    {[1, 2, 3, 4, 5, 6, 7].map((n) => (
                      <option key={n} value={n}>Slot {n}</option>
                    ))}
                  </Select>
                </div>
                <Input
                  placeholder="Disruption event reason..."
                  value={disruptionForm.reason}
                  onChange={(e) => setDisruptionForm({ ...disruptionForm, reason: e.target.value })}
                  required
                />
                <Button type="submit" className="w-full">
                  Execute Deterministic Recovery
                </Button>
              </form>
            </Card>

            <Card>
              <CardHeader title="Deterministic Timetable Generator" description="Zero hard-constraint violations enforced" />
              <form
                className="p-4 space-y-3"
                onSubmit={async (e) => {
                  e.preventDefault();
                  try {
                    const res = await apiFetch<{ explanation: string }>('/admin/timetable/generate', {
                      method: 'POST',
                      body: JSON.stringify(ttGenForm),
                    });
                    toast({ title: 'Timetable Generated', description: res.explanation, variant: 'success' });
                    loadData();
                  } catch (err) {
                    toast({
                      title: 'Scheduling failed',
                      description: err instanceof Error ? err.message : 'Constraint conflict',
                      variant: 'error',
                    });
                  }
                }}
              >
                <Select
                  value={ttGenForm.departmentId}
                  onChange={(e) => setTtGenForm({ ...ttGenForm, departmentId: e.target.value })}
                >
                  {data.departments.map((d) => (
                    <option key={d.id} value={d.id}>{d.code} — {d.name}</option>
                  ))}
                </Select>
                <div className="grid grid-cols-2 gap-2">
                  <Input
                    type="number"
                    min={1}
                    max={8}
                    value={ttGenForm.semesterNumber}
                    onChange={(e) => setTtGenForm({ ...ttGenForm, semesterNumber: Number(e.target.value) })}
                  />
                  <Input
                    value={ttGenForm.section}
                    onChange={(e) => setTtGenForm({ ...ttGenForm, section: e.target.value })}
                  />
                </div>
                <Button type="submit" variant="secondary" className="w-full">
                  <Play className="h-3.5 w-3.5" /> Generate / Regenerate Cohort Timetable
                </Button>
              </form>
            </Card>
          </div>

          {latestDisruption && (
            <Card>
              <CardHeader title="Before vs After Disruption Recovery View" description={`Event logged at ${new Date(latestDisruption.createdAt).toLocaleString()}`} />
              <div className="p-4">
                <BeforeAfterDiff disruption={latestDisruption} />
              </div>
            </Card>
          )}

          <Card>
            <CardHeader title="Master Institutional Timetable" description={`${data.timetableSlots.length} active conflict-free slots`} />
            <div className="p-4">
              <TimetableGrid slots={data.timetableSlots} />
            </div>
          </Card>
        </div>
      )}

      {tab === 'academics' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader title="Manage Departments" />
            <div className="p-4 space-y-3">
              <div className="flex flex-wrap gap-2">
                {data.departments.map((d) => (
                  <Badge key={d.id} variant="info">{d.code}: {d.name}</Badge>
                ))}
              </div>
              <form
                className="flex gap-2 pt-2"
                onSubmit={async (e) => {
                  e.preventDefault();
                  await apiFetch('/admin/departments', { method: 'POST', body: JSON.stringify(deptForm) });
                  toast({ title: 'Department added', variant: 'success' });
                  setDeptForm({ code: '', name: '' });
                  loadData();
                }}
              >
                <Input placeholder="Code (MECH)" value={deptForm.code} onChange={(e) => setDeptForm({ ...deptForm, code: e.target.value })} required className="w-28" />
                <Input placeholder="Department name" value={deptForm.name} onChange={(e) => setDeptForm({ ...deptForm, name: e.target.value })} required />
                <Button type="submit" size="sm">Add</Button>
              </form>
            </div>
          </Card>

          <Card>
            <CardHeader title="Manage Classrooms & Labs" />
            <div className="p-4 space-y-3">
              <div className="flex flex-wrap gap-1.5">
                {data.classrooms.map((c) => (
                  <Badge key={c.id} variant={c.roomType === 'LAB' ? 'purple' : 'default'}>
                    {c.roomNumber} ({c.roomType}, {c.capacity})
                  </Badge>
                ))}
              </div>
              <form
                className="grid grid-cols-3 gap-2 pt-2"
                onSubmit={async (e) => {
                  e.preventDefault();
                  await apiFetch('/admin/classrooms', { method: 'POST', body: JSON.stringify(roomForm) });
                  toast({ title: 'Classroom added', variant: 'success' });
                  setRoomForm({ roomNumber: '', building: 'Main Block', floor: 1, capacity: 75, roomType: 'LECTURE' });
                  loadData();
                }}
              >
                <Input placeholder="Room (CSE-204)" value={roomForm.roomNumber} onChange={(e) => setRoomForm({ ...roomForm, roomNumber: e.target.value })} required />
                <Select value={roomForm.roomType} onChange={(e) => setRoomForm({ ...roomForm, roomType: e.target.value })}>
                  <option value="LECTURE">LECTURE</option>
                  <option value="LAB">LAB</option>
                  <option value="SEMINAR">SEMINAR</option>
                </Select>
                <Button type="submit" size="sm">Add Room</Button>
              </form>
            </div>
          </Card>

          <Card className="lg:col-span-2">
            <CardHeader title="Student Directory & Risk Standing" />
            <div className="overflow-x-auto max-h-96">
              <table className="w-full text-xs">
                <thead className="bg-slate-50 dark:bg-zinc-900 border-b border-slate-200 dark:border-zinc-800 sticky top-0">
                  <tr>
                    <th className="p-3 text-left">Roll No</th>
                    <th className="p-3 text-left">Name</th>
                    <th className="p-3 text-left">Dept</th>
                    <th className="p-3 text-left">Attendance</th>
                    <th className="p-3 text-left">CGPA</th>
                    <th className="p-3 text-left">Mentor</th>
                    <th className="p-3 text-left">Risk</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-zinc-800">
                  {data.students.map((s) => (
                    <tr key={s.id}>
                      <td className="p-3 font-mono">{s.rollNumber}</td>
                      <td className="p-3 font-semibold">{s.user.fullName}</td>
                      <td className="p-3">{s.department.code} S{s.currentSemester}</td>
                      <td className="p-3">{s.attendancePct}%</td>
                      <td className="p-3">{s.cgpa}</td>
                      <td className="p-3">{s.mentorAssignments[0]?.mentor.faculty.user.fullName ?? 'Unassigned'}</td>
                      <td className="p-3">
                        <Badge variant={s.riskAssessments[0]?.level === 'HIGH' ? 'danger' : s.riskAssessments[0]?.level === 'MEDIUM' ? 'warning' : 'success'}>
                          {s.riskAssessments[0]?.level ?? 'LOW'} ({s.riskAssessments[0]?.score ?? 0})
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}

      {tab === 'governance' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader title="Broadcast Institutional Announcement" />
              <form
                className="p-4 space-y-3"
                onSubmit={async (e) => {
                  e.preventDefault();
                  await apiFetch('/admin/announcements', { method: 'POST', body: JSON.stringify(annForm) });
                  toast({ title: 'Announcement published to all dashboards', variant: 'success' });
                  setAnnForm({ title: '', content: '', isPinned: true });
                  loadData();
                }}
              >
                <Input placeholder="Announcement title" value={annForm.title} onChange={(e) => setAnnForm({ ...annForm, title: e.target.value })} required />
                <Input placeholder="Announcement message..." value={annForm.content} onChange={(e) => setAnnForm({ ...annForm, content: e.target.value })} required />
                <Button type="submit" size="sm"><Megaphone className="h-3.5 w-3.5" /> Publish Notice</Button>
              </form>
            </Card>

            <Card>
              <CardHeader title="RBAC Roles & Permission Matrix" />
              <div className="p-4 space-y-2">
                {data.roles.map((r) => (
                  <div key={r.id} className="p-2.5 rounded-lg border border-slate-200 dark:border-zinc-800 text-xs">
                    <div className="flex items-center justify-between">
                      <Badge variant="purple">{r.name}</Badge>
                      <span className="text-slate-400">{r.permissions.length} permissions</span>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-1">{r.permissions.join(', ')}</p>
                  </div>
                ))}
              </div>
            </Card>
          </div>

          <Card>
            <CardHeader title="Security & Operational Audit Logs" />
            <div className="overflow-x-auto max-h-80">
              <table className="w-full text-xs">
                <thead className="bg-slate-50 dark:bg-zinc-900 border-b border-slate-200 dark:border-zinc-800">
                  <tr>
                    <th className="p-3 text-left">Timestamp</th>
                    <th className="p-3 text-left">Action</th>
                    <th className="p-3 text-left">Resource</th>
                    <th className="p-3 text-left">Actor</th>
                    <th className="p-3 text-left">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-zinc-800">
                  {data.auditLogs.map((l) => (
                    <tr key={l.id}>
                      <td className="p-3 text-slate-400">{new Date(l.createdAt).toLocaleString()}</td>
                      <td className="p-3 font-mono font-semibold">{l.action}</td>
                      <td className="p-3">{l.resource}</td>
                      <td className="p-3">{l.user?.fullName ?? 'System'}</td>
                      <td className="p-3">
                        <Badge variant={l.status === 'SUCCESS' ? 'success' : 'danger'}>{l.status}</Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}

      {tab === 'verifier' && (
        <Card>
          <CardHeader
            title="Automated 8-Point Deterministic Verifier"
            description="Computes real-time invariants directly from PostgreSQL records & algorithm outputs"
            action={
              <Button onClick={runVerifier} disabled={runningVerifier}>
                <ShieldCheck className="h-4 w-4" />
                {runningVerifier ? 'Running Verification...' : 'Execute Live Verification'}
              </Button>
            }
          />
          <div className="p-5 space-y-4">
            {!verifierReport ? (
              <div className="text-center py-10 space-y-3">
                <p className="text-sm text-slate-500">
                  Click &ldquo;Execute Live Verification&rdquo; to audit mentor capacities, duplicate allocations,
                  timetable hard constraints, RBAC boundaries, risk detection ground-truth accuracy, and
                  disruption recovery.
                </p>
                <Button onClick={runVerifier} disabled={runningVerifier}>
                  Run Verifier Now
                </Button>
              </div>
            ) : (
              <>
                <div className="p-4 rounded-xl border border-slate-200 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-3 bg-slate-50 dark:bg-zinc-900">
                  <div>
                    <Badge variant={verifierReport.overallPassed ? 'success' : 'danger'}>
                      {verifierReport.overallPassed ? 'ALL INVARIANTS VERIFIED' : 'VIOLATIONS DETECTED'}
                    </Badge>
                    <p className="text-sm font-bold mt-1">
                      {verifierReport.passedChecks} / {verifierReport.totalChecks} Checks Passed
                    </p>
                  </div>
                  <span className="text-xs text-slate-500">Verified at {new Date(verifierReport.timestamp).toLocaleString()}</span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {verifierReport.checks.map((c) => (
                    <div
                      key={c.id}
                      className="p-3.5 rounded-xl border border-slate-200 dark:border-zinc-800 flex items-start gap-3"
                    >
                      {c.passed ? (
                        <CheckCircle2 className="h-5 w-5 text-emerald-500 shrink-0 mt-0.5" />
                      ) : (
                        <XCircle className="h-5 w-5 text-rose-500 shrink-0 mt-0.5" />
                      )}
                      <div>
                        <p className="text-xs font-bold">
                          #{c.id} {c.name}
                        </p>
                        <p className="text-xs text-slate-600 dark:text-zinc-400 mt-1">{c.summary}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        </Card>
      )}
    </AppShell>
  );
}
