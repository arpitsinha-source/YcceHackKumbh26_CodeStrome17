'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import {
  Users,
  AlertTriangle,
  CalendarClock,
  ClipboardList,
  Calendar,
  Download,
  ArrowUpRight,
  Search,
  CheckCircle2,
} from 'lucide-react';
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

interface MenteeItem {
  id: string;
  rollNumber: string;
  currentSemester: number;
  cgpa: number;
  attendancePct: number;
  activeBacklogs: number;
  user: { fullName: string; email: string };
  department: { code: string };
  riskAssessments: Array<{ score: number; level: 'LOW' | 'MEDIUM' | 'HIGH'; reasons: string[] }>;
}

interface FacultyDashboardData {
  faculty: {
    id: string;
    employeeCode: string;
    designation: string;
    user: { fullName: string };
    department: { code: string; name: string };
  };
  mentorLoad: { currentCount: number; maxCapacity: number };
  mentees: MenteeItem[];
  meetings: Array<{
    id: string;
    scheduledAt: string;
    status: string;
    mode: string;
    agenda: string;
    outcomeSummary?: string;
    escalatedToHod: boolean;
    student: { user: { fullName: string } };
  }>;
  actionPlans: Array<{
    id: string;
    title: string;
    description: string;
    category: string;
    dueDate: string;
    status: string;
    escalatedToHod: boolean;
    student: { user: { fullName: string } };
  }>;
  riskAlerts: Array<{
    id: string;
    level: 'LOW' | 'MEDIUM' | 'HIGH';
    status: string;
    interventionNote?: string;
    escalatedToHod: boolean;
    student: { user: { fullName: string }; rollNumber: string };
    riskAssessment: { score: number; reasons: string[] };
  }>;
  timetable: TimetableSlotItem[];
}

export default function FacultyDashboardPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const { toast } = useToast();

  const [tab, setTab] = useState('mentees');
  const [data, setData] = useState<FacultyDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [riskFilter, setRiskFilter] = useState('ALL');

  const [meetingForm, setMeetingForm] = useState({
    studentId: '',
    scheduledAt: '2026-12-22T11:00',
    mode: 'IN_PERSON',
    agenda: '',
    escalatedToHod: false,
  });

  const [planForm, setPlanForm] = useState({
    studentId: '',
    title: '',
    description: '',
    category: 'ACADEMICS',
    dueDate: '2027-01-15',
  });

  const [interventionNotes, setInterventionNotes] = useState<Record<string, string>>({});

  const loadData = useCallback(async () => {
    try {
      const res = await apiFetch<FacultyDashboardData>('/faculty/dashboard');
      setData(res);
      if (res.mentees.length > 0 && !meetingForm.studentId) {
        setMeetingForm((p) => ({ ...p, studentId: res.mentees[0].id }));
        setPlanForm((p) => ({ ...p, studentId: res.mentees[0].id }));
      }
    } catch (err) {
      toast({ title: 'Load error', description: err instanceof Error ? err.message : 'Error', variant: 'error' });
    } finally {
      setLoading(false);
    }
  }, [meetingForm.studentId, toast]);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      router.replace('/login');
      return;
    }
    if (user.roleType !== 'FACULTY') {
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

  const filteredMentees = data.mentees.filter((m) => {
    const matchesSearch =
      m.user.fullName.toLowerCase().includes(search.toLowerCase()) ||
      m.rollNumber.toLowerCase().includes(search.toLowerCase());
    const level = m.riskAssessments[0]?.level ?? 'LOW';
    const matchesRisk = riskFilter === 'ALL' || level === riskFilter;
    return matchesSearch && matchesRisk;
  });

  const highRiskCount = data.mentees.filter((m) => m.riskAssessments[0]?.level === 'HIGH').length;
  const openAlerts = data.riskAlerts.filter((a) => a.status !== 'RESOLVED').length;

  const navItems: NavItem[] = [
    { id: 'mentees', label: 'Assigned Mentees', icon: Users, badge: data.mentees.length },
    { id: 'alerts', label: 'Risk Alerts & Escalation', icon: AlertTriangle, badge: openAlerts },
    { id: 'meetings', label: 'Mentor Meetings', icon: CalendarClock, badge: data.meetings.length },
    { id: 'plans', label: 'Action Plans', icon: ClipboardList, badge: data.actionPlans.length },
    { id: 'timetable', label: 'Teaching Timetable', icon: Calendar },
  ];

  const handleIntervene = async (alertId: string, escalateToHod: boolean) => {
    const note = interventionNotes[alertId] || 'Mentor counselling session initiated.';
    try {
      await apiFetch(`/faculty/risk-alerts/${alertId}/intervene`, {
        method: 'POST',
        body: JSON.stringify({ interventionNote: note, escalateToHod }),
      });
      toast({
        title: escalateToHod ? 'Escalated to HOD' : 'Intervention logged',
        variant: 'success',
      });
      loadData();
    } catch (err) {
      toast({ title: 'Action failed', description: err instanceof Error ? err.message : 'Error', variant: 'error' });
    }
  };

  const handleScheduleMeeting = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/faculty/meetings', {
        method: 'POST',
        body: JSON.stringify(meetingForm),
      });
      toast({ title: 'Mentor meeting scheduled & student notified', variant: 'success' });
      setMeetingForm((p) => ({ ...p, agenda: '', escalatedToHod: false }));
      loadData();
    } catch (err) {
      toast({ title: 'Failed', description: err instanceof Error ? err.message : 'Error', variant: 'error' });
    }
  };

  const handleCreatePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/faculty/action-plans', {
        method: 'POST',
        body: JSON.stringify(planForm),
      });
      toast({ title: 'Action plan created', variant: 'success' });
      setPlanForm((p) => ({ ...p, title: '', description: '' }));
      loadData();
    } catch (err) {
      toast({ title: 'Failed', description: err instanceof Error ? err.message : 'Error', variant: 'error' });
    }
  };

  return (
    <AppShell
      navItems={navItems}
      activeTab={tab}
      onTabChange={setTab}
      title={`${data.faculty.user.fullName} — Mentor Workspace`}
      subtitle={`${data.faculty.employeeCode} · ${data.faculty.designation} · ${data.faculty.department.name}`}
      headerActions={
        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            onClick={() => downloadReport('/faculty/reports/mentees.csv', 'mentee-report.csv')}
          >
            <Download className="h-3.5 w-3.5" /> CSV
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => downloadReport('/faculty/reports/mentees.pdf', 'mentee-report.pdf')}
          >
            <Download className="h-3.5 w-3.5" /> PDF
          </Button>
        </div>
      }
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard
          label="Mentor Load Capacity"
          value={`${data.mentorLoad.currentCount} / ${data.mentorLoad.maxCapacity}`}
          hint="Strictly enforced capacity limit"
          icon={Users}
          accent="blue"
        />
        <StatCard
          label="High-Risk Mentees"
          value={highRiskCount}
          hint="Requires mentor intervention"
          icon={AlertTriangle}
          accent={highRiskCount > 0 ? 'rose' : 'emerald'}
        />
        <StatCard
          label="Logged Meetings"
          value={data.meetings.length}
          hint="Structured mentorship logs"
          icon={CalendarClock}
          accent="violet"
        />
        <StatCard
          label="Active Action Plans"
          value={data.actionPlans.filter((p) => p.status !== 'COMPLETED').length}
          hint="Follow-up tracking"
          icon={CheckCircle2}
          accent="amber"
        />
      </div>

      {tab === 'mentees' && (
        <Card>
          <CardHeader
            title="Assigned Mentees"
            description="Deterministic academic, attendance & risk monitoring"
            action={
              <div className="flex items-center gap-2">
                <div className="relative">
                  <Search className="h-3.5 w-3.5 absolute left-2.5 top-2.5 text-slate-400" />
                  <Input
                    placeholder="Search roll or name..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="pl-8 w-44"
                  />
                </div>
                <Select value={riskFilter} onChange={(e) => setRiskFilter(e.target.value)} className="w-32">
                  <option value="ALL">All Risks</option>
                  <option value="HIGH">High Risk</option>
                  <option value="MEDIUM">Medium Risk</option>
                  <option value="LOW">Low Risk</option>
                </Select>
              </div>
            }
          />
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-slate-50 dark:bg-zinc-900 border-b border-slate-200 dark:border-zinc-800">
                <tr>
                  <th className="p-3 text-left">Roll No</th>
                  <th className="p-3 text-left">Student</th>
                  <th className="p-3 text-left">Attendance</th>
                  <th className="p-3 text-left">CGPA</th>
                  <th className="p-3 text-left">Backlogs</th>
                  <th className="p-3 text-left">Risk Level</th>
                  <th className="p-3 text-left">Explainable Factors</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-zinc-800">
                {filteredMentees.map((m) => {
                  const risk = m.riskAssessments[0];
                  return (
                    <tr key={m.id} className="hover:bg-slate-50/50 dark:hover:bg-zinc-900/40">
                      <td className="p-3 font-mono font-semibold">{m.rollNumber}</td>
                      <td className="p-3">
                        <p className="font-semibold">{m.user.fullName}</p>
                        <p className="text-[11px] text-slate-500">{m.user.email}</p>
                      </td>
                      <td className="p-3">
                        <Badge variant={m.attendancePct < 75 ? 'danger' : 'success'}>
                          {m.attendancePct}%
                        </Badge>
                      </td>
                      <td className="p-3 font-semibold">{m.cgpa.toFixed(2)}</td>
                      <td className="p-3">{m.activeBacklogs}</td>
                      <td className="p-3">
                        <Badge
                          variant={
                            risk?.level === 'HIGH'
                              ? 'danger'
                              : risk?.level === 'MEDIUM'
                                ? 'warning'
                                : 'success'
                          }
                        >
                          {risk?.level ?? 'LOW'} ({risk?.score ?? 0})
                        </Badge>
                      </td>
                      <td className="p-3 max-w-xs text-[11px] text-slate-500 dark:text-zinc-400">
                        {risk?.reasons?.[0] ?? 'Healthy'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {tab === 'alerts' && (
        <div className="space-y-4">
          {data.riskAlerts.map((alert) => (
            <Card key={alert.id} className="p-4">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <Badge variant={alert.level === 'HIGH' ? 'danger' : 'warning'}>{alert.level}</Badge>
                    <span className="text-sm font-bold">
                      {alert.student.rollNumber} — {alert.student.user.fullName}
                    </span>
                    <Badge variant={alert.escalatedToHod ? 'purple' : 'info'}>{alert.status}</Badge>
                  </div>
                  <ul className="text-xs text-slate-600 dark:text-zinc-400 list-disc list-inside">
                    {alert.riskAssessment.reasons.map((r, i) => (
                      <li key={i}>{r}</li>
                    ))}
                  </ul>
                  {alert.interventionNote && (
                    <p className="text-xs text-emerald-600 dark:text-emerald-400">
                      Logged Intervention: {alert.interventionNote}
                    </p>
                  )}
                </div>

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 min-w-[300px]">
                  <Input
                    placeholder="Record intervention action..."
                    value={interventionNotes[alert.id] ?? ''}
                    onChange={(e) =>
                      setInterventionNotes((p) => ({ ...p, [alert.id]: e.target.value }))
                    }
                  />
                  <Button size="sm" onClick={() => handleIntervene(alert.id, false)}>
                    Save Action
                  </Button>
                  <Button
                    size="sm"
                    variant="danger"
                    onClick={() => handleIntervene(alert.id, true)}
                  >
                    Escalate HOD <ArrowUpRight className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {tab === 'meetings' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Card className="lg:col-span-1">
            <CardHeader title="Schedule Mentor Meeting" />
            <form onSubmit={handleScheduleMeeting} className="p-4 space-y-3">
              <div>
                <label className="text-xs font-medium">Select Mentee</label>
                <Select
                  value={meetingForm.studentId}
                  onChange={(e) => setMeetingForm({ ...meetingForm, studentId: e.target.value })}
                  className="mt-1"
                >
                  {data.mentees.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.rollNumber} — {m.user.fullName}
                    </option>
                  ))}
                </Select>
              </div>
              <div>
                <label className="text-xs font-medium">Date & Time</label>
                <Input
                  type="datetime-local"
                  value={meetingForm.scheduledAt}
                  onChange={(e) => setMeetingForm({ ...meetingForm, scheduledAt: e.target.value })}
                  className="mt-1"
                  required
                />
              </div>
              <div>
                <label className="text-xs font-medium">Agenda</label>
                <Input
                  placeholder="Attendance review / academic counseling"
                  value={meetingForm.agenda}
                  onChange={(e) => setMeetingForm({ ...meetingForm, agenda: e.target.value })}
                  className="mt-1"
                  required
                />
              </div>
              <label className="flex items-center gap-2 text-xs">
                <input
                  type="checkbox"
                  checked={meetingForm.escalatedToHod}
                  onChange={(e) => setMeetingForm({ ...meetingForm, escalatedToHod: e.target.checked })}
                />
                Flag / Escalate to HOD
              </label>
              <Button type="submit" className="w-full">Schedule Meeting</Button>
            </form>
          </Card>

          <Card className="lg:col-span-2">
            <CardHeader title="Structured Meeting Logs" />
            <div className="p-4 space-y-3">
              {data.meetings.map((m) => (
                <div key={m.id} className="p-3 rounded-lg border border-slate-200 dark:border-zinc-800 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold">{m.student.user.fullName} — {m.agenda}</span>
                    <div className="flex items-center gap-1.5">
                      {m.escalatedToHod && <Badge variant="danger">HOD Escalated</Badge>}
                      <Badge variant={m.status === 'COMPLETED' ? 'success' : 'info'}>{m.status}</Badge>
                    </div>
                  </div>
                  <p className="text-slate-500 mt-1">{new Date(m.scheduledAt).toLocaleString()} · {m.mode}</p>
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}

      {tab === 'plans' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Card className="lg:col-span-1">
            <CardHeader title="Create Student Action Plan" />
            <form onSubmit={handleCreatePlan} className="p-4 space-y-3">
              <Select
                value={planForm.studentId}
                onChange={(e) => setPlanForm({ ...planForm, studentId: e.target.value })}
              >
                {data.mentees.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.rollNumber} — {m.user.fullName}
                  </option>
                ))}
              </Select>
              <Input
                placeholder="Action plan title"
                value={planForm.title}
                onChange={(e) => setPlanForm({ ...planForm, title: e.target.value })}
                required
              />
              <Input
                placeholder="Detailed steps & milestones"
                value={planForm.description}
                onChange={(e) => setPlanForm({ ...planForm, description: e.target.value })}
                required
              />
              <Select
                value={planForm.category}
                onChange={(e) => setPlanForm({ ...planForm, category: e.target.value })}
              >
                <option value="ATTENDANCE">Attendance</option>
                <option value="ACADEMICS">Academics</option>
                <option value="SKILLS">Skills</option>
                <option value="PLACEMENT">Placement</option>
              </Select>
              <Input
                type="date"
                value={planForm.dueDate}
                onChange={(e) => setPlanForm({ ...planForm, dueDate: e.target.value })}
                required
              />
              <Button type="submit" className="w-full">Assign Action Plan</Button>
            </form>
          </Card>

          <Card className="lg:col-span-2">
            <CardHeader title="Follow-Up Action Plans" />
            <div className="p-4 space-y-3">
              {data.actionPlans.map((p) => (
                <div key={p.id} className="p-3 rounded-lg border border-slate-200 dark:border-zinc-800 text-xs flex justify-between items-start gap-3">
                  <div>
                    <p className="font-semibold">{p.student.user.fullName}: {p.title}</p>
                    <p className="text-slate-500 mt-0.5">{p.description}</p>
                    <p className="text-[11px] text-slate-400 mt-1">Due {new Date(p.dueDate).toLocaleDateString()} · {p.category}</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <Badge variant={p.status === 'COMPLETED' ? 'success' : p.status === 'ESCALATED' ? 'danger' : 'warning'}>
                      {p.status}
                    </Badge>
                    {p.status !== 'COMPLETED' && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={async () => {
                          await apiFetch(`/faculty/action-plans/${p.id}`, {
                            method: 'PATCH',
                            body: JSON.stringify({ status: 'COMPLETED' }),
                          });
                          loadData();
                        }}
                      >
                        Mark Done
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}

      {tab === 'timetable' && (
        <Card>
          <CardHeader title="Personal Teaching Timetable" description="Conflict-free assigned classes" />
          <div className="p-4">
            <TimetableGrid slots={data.timetable} />
          </div>
        </Card>
      )}
    </AppShell>
  );
}
