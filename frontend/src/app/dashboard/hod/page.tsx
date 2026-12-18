'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import {
  Building2,
  AlertTriangle,
  Users,
  ShieldAlert,
  MessageSquareWarning,
  Calendar,
  Download,
  ShieldCheck,
  CheckCircle2,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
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
  StatCard,
} from '@/components/ui/primitives';
import { TimetableGrid, TimetableSlotItem } from '@/components/timetable/TimetableGrid';

interface HodDashboardData {
  department: { code: string; name: string } | null;
  summary: {
    totalStudents: number;
    totalFaculty: number;
    avgAttendance: number;
    avgCgpa: number;
    highRiskCount: number;
    mediumRiskCount: number;
    lowRiskCount: number;
    escalatedCount: number;
    openGrievances: number;
  };
  highRiskStudents: Array<{
    id: string;
    rollNumber: string;
    attendancePct: number;
    cgpa: number;
    activeBacklogs: number;
    user: { fullName: string };
    riskAssessments: Array<{ score: number; reasons: string[] }>;
  }>;
  mentorLoad: Array<{
    mentorId: string;
    facultyName: string;
    departmentCode: string;
    assignedCount: number;
    maxCapacity: number;
  }>;
  facultyWorkload: Array<{
    facultyId: string;
    name: string;
    employeeCode: string;
    designation: string;
    weeklyTeachingHours: number;
    maxWeeklyHours: number;
    menteeCount: number;
  }>;
  escalatedAlerts: Array<{
    id: string;
    status: string;
    interventionNote?: string;
    hodResolution?: string;
    student: { rollNumber: string; user: { fullName: string } };
    mentor?: { faculty: { user: { fullName: string } } };
    riskAssessment: { score: number; reasons: string[] };
  }>;
  grievances: Array<{
    id: string;
    ticketNumber: string;
    category: string;
    subject: string;
    priority: string;
    status: string;
    slaDeadline: string;
    resolution?: string;
    student: { user: { fullName: string } };
  }>;
  leaveRequests: Array<{
    id: string;
    requestCode: string;
    type: string;
    title: string;
    status: string;
    student: { user: { fullName: string } };
  }>;
  timetable: TimetableSlotItem[];
}

export default function HodDashboardPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const { toast } = useToast();

  const [tab, setTab] = useState('overview');
  const [data, setData] = useState<HodDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [resolutions, setResolutions] = useState<Record<string, string>>({});

  const loadData = useCallback(async () => {
    try {
      const res = await apiFetch<HodDashboardData>('/hod/dashboard');
      setData(res);
    } catch (err) {
      toast({ title: 'Load error', description: err instanceof Error ? err.message : 'Error', variant: 'error' });
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      router.replace('/login');
      return;
    }
    if (user.roleType !== 'HOD') {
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

  const navItems: NavItem[] = [
    { id: 'overview', label: 'Dept Analytics', icon: Building2 },
    { id: 'risk', label: 'High-Risk & Escalations', icon: ShieldAlert, badge: data.summary.escalatedCount },
    { id: 'workload', label: 'Mentor & Faculty Load', icon: Users },
    { id: 'governance', label: 'Grievances & Requests', icon: MessageSquareWarning, badge: data.summary.openGrievances },
    { id: 'timetable', label: 'Dept Timetable', icon: Calendar },
  ];

  const riskPie = [
    { name: 'Low Risk', value: data.summary.lowRiskCount, color: '#10b981' },
    { name: 'Medium Risk', value: data.summary.mediumRiskCount, color: '#f59e0b' },
    { name: 'High Risk', value: data.summary.highRiskCount, color: '#ef4444' },
  ];

  return (
    <AppShell
      navItems={navItems}
      activeTab={tab}
      onTabChange={setTab}
      title={`HOD Console — ${data.department?.name ?? 'Department'}`}
      subtitle={`${data.department?.code ?? ''} · ${data.summary.totalStudents} Students · ${data.summary.totalFaculty} Faculty`}
      headerActions={
        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            onClick={() => downloadReport('/hod/reports/department.csv', 'department-report.csv')}
          >
            <Download className="h-3.5 w-3.5" /> CSV
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => downloadReport('/hod/reports/department.pdf', 'department-report.pdf')}
          >
            <Download className="h-3.5 w-3.5" /> PDF
          </Button>
        </div>
      }
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard
          label="Department Attendance"
          value={`${data.summary.avgAttendance}%`}
          hint={`Avg CGPA: ${data.summary.avgCgpa}`}
          icon={CheckCircle2}
          accent="emerald"
        />
        <StatCard
          label="High-Risk Students"
          value={data.summary.highRiskCount}
          hint={`${data.summary.mediumRiskCount} medium-risk`}
          icon={AlertTriangle}
          accent="rose"
        />
        <StatCard
          label="Escalated Cases"
          value={data.summary.escalatedCount}
          hint="Mentor escalations to HOD"
          icon={ShieldAlert}
          accent="amber"
        />
        <StatCard
          label="Open Grievances"
          value={data.summary.openGrievances}
          hint="SLA-tracked tickets"
          icon={MessageSquareWarning}
          accent="violet"
        />
      </div>

      {tab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader title="Department Risk Distribution" description="Deterministic student risk breakdown" />
            <div className="p-4 h-72">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={riskPie} dataKey="value" nameKey="name" innerRadius={55} outerRadius={90} paddingAngle={4}>
                    {riskPie.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </Card>

          <Card>
            <CardHeader title="Mentor Allocation Balance" description="Assigned mentees vs capacity cap" />
            <div className="p-4 h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.mentorLoad}>
                  <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.15} />
                  <XAxis dataKey="facultyName" fontSize={10} />
                  <YAxis fontSize={11} />
                  <Tooltip />
                  <Bar dataKey="assignedCount" name="Mentees" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="maxCapacity" name="Max Cap" fill="#64748b" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </div>
      )}

      {tab === 'risk' && (
        <div className="space-y-6">
          <Card>
            <CardHeader title="Escalated Student Cases" description="Action mentor escalations directly" />
            <div className="p-4 space-y-3">
              {data.escalatedAlerts.map((a) => (
                <div key={a.id} className="p-3.5 rounded-xl border border-slate-200 dark:border-zinc-800 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Badge variant="danger">Score {a.riskAssessment.score}</Badge>
                      <span className="text-sm font-bold">
                        {a.student.rollNumber} — {a.student.user.fullName}
                      </span>
                      <span className="text-xs text-slate-500">
                        Mentor: {a.mentor?.faculty.user.fullName ?? 'N/A'}
                      </span>
                    </div>
                    <Badge variant={a.status === 'RESOLVED' ? 'success' : 'warning'}>{a.status}</Badge>
                  </div>
                  <p className="text-xs text-slate-500">{a.riskAssessment.reasons.join(' · ')}</p>
                  {a.hodResolution ? (
                    <p className="text-xs text-emerald-600 dark:text-emerald-400">HOD Resolution: {a.hodResolution}</p>
                  ) : (
                    <div className="flex gap-2 pt-1">
                      <Input
                        placeholder="Enter HOD resolution / parent counseling note..."
                        value={resolutions[a.id] ?? ''}
                        onChange={(e) => setResolutions((p) => ({ ...p, [a.id]: e.target.value }))}
                      />
                      <Button
                        size="sm"
                        onClick={async () => {
                          await apiFetch(`/hod/escalations/${a.id}/resolve`, {
                            method: 'PATCH',
                            body: JSON.stringify({
                              hodResolution: resolutions[a.id] || 'Parent counseling and remedial classes mandated.',
                              status: 'RESOLVED',
                            }),
                          });
                          toast({ title: 'Escalation resolved', variant: 'success' });
                          loadData();
                        }}
                      >
                        <ShieldCheck className="h-3.5 w-3.5" /> Resolve
                      </Button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </Card>

          <Card>
            <CardHeader title="All High-Risk Department Students" />
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-slate-50 dark:bg-zinc-900 border-b border-slate-200 dark:border-zinc-800">
                  <tr>
                    <th className="p-3 text-left">Roll No</th>
                    <th className="p-3 text-left">Name</th>
                    <th className="p-3 text-left">Attendance</th>
                    <th className="p-3 text-left">CGPA</th>
                    <th className="p-3 text-left">Backlogs</th>
                    <th className="p-3 text-left">Reasons</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-zinc-800">
                  {data.highRiskStudents.map((s) => (
                    <tr key={s.id}>
                      <td className="p-3 font-mono">{s.rollNumber}</td>
                      <td className="p-3 font-semibold">{s.user.fullName}</td>
                      <td className="p-3"><Badge variant="danger">{s.attendancePct}%</Badge></td>
                      <td className="p-3">{s.cgpa}</td>
                      <td className="p-3">{s.activeBacklogs}</td>
                      <td className="p-3 text-slate-500">{s.riskAssessments[0]?.reasons.join('; ')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}

      {tab === 'workload' && (
        <Card>
          <CardHeader title="Faculty Teaching & Mentorship Workload" />
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-slate-50 dark:bg-zinc-900 border-b border-slate-200 dark:border-zinc-800">
                <tr>
                  <th className="p-3 text-left">Code</th>
                  <th className="p-3 text-left">Faculty</th>
                  <th className="p-3 text-left">Designation</th>
                  <th className="p-3 text-left">Weekly Teaching Hrs</th>
                  <th className="p-3 text-left">Active Mentees</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-zinc-800">
                {data.facultyWorkload.map((f) => (
                  <tr key={f.facultyId}>
                    <td className="p-3 font-mono">{f.employeeCode}</td>
                    <td className="p-3 font-semibold">{f.name}</td>
                    <td className="p-3">{f.designation}</td>
                    <td className="p-3">
                      <Badge variant={f.weeklyTeachingHours > f.maxWeeklyHours ? 'danger' : 'info'}>
                        {f.weeklyTeachingHours} / {f.maxWeeklyHours} hrs
                      </Badge>
                    </td>
                    <td className="p-3">{f.menteeCount}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {tab === 'governance' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader title="Grievance Monitoring & SLA" />
            <div className="p-4 space-y-3">
              {data.grievances.map((g) => (
                <div key={g.id} className="p-3 rounded-lg border border-slate-200 dark:border-zinc-800 text-xs space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="font-semibold">{g.ticketNumber} · {g.subject}</span>
                    <Badge variant={g.status === 'RESOLVED' ? 'success' : 'warning'}>{g.status}</Badge>
                  </div>
                  <p className="text-slate-500">{g.student.user.fullName} · {g.category} · Priority {g.priority}</p>
                  {g.status !== 'RESOLVED' && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={async () => {
                        await apiFetch(`/hod/grievances/${g.id}`, {
                          method: 'PATCH',
                          body: JSON.stringify({ status: 'RESOLVED', resolution: 'Reviewed and resolved by HOD.' }),
                        });
                        toast({ title: 'Grievance marked resolved', variant: 'success' });
                        loadData();
                      }}
                    >
                      Mark Resolved
                    </Button>
                  )}
                </div>
              ))}
            </div>
          </Card>

          <Card>
            <CardHeader title="Leave, Bonafide & NOC Approvals" />
            <div className="p-4 space-y-3">
              {data.leaveRequests.map((r) => (
                <div key={r.id} className="p-3 rounded-lg border border-slate-200 dark:border-zinc-800 text-xs flex justify-between items-center gap-2">
                  <div>
                    <p className="font-semibold">{r.requestCode} · {r.title}</p>
                    <p className="text-slate-500">{r.student.user.fullName} · {r.type}</p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Badge variant={r.status === 'APPROVED' ? 'success' : r.status === 'REJECTED' ? 'danger' : 'warning'}>
                      {r.status}
                    </Badge>
                    {r.status !== 'APPROVED' && (
                      <Button
                        size="sm"
                        onClick={async () => {
                          await apiFetch(`/hod/leave-requests/${r.id}`, {
                            method: 'PATCH',
                            body: JSON.stringify({ status: 'APPROVED', reviewerNote: 'Approved by HOD.' }),
                          });
                          toast({ title: 'Request approved', variant: 'success' });
                          loadData();
                        }}
                      >
                        Approve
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
          <CardHeader title="Department Timetable Monitoring" />
          <div className="p-4">
            <TimetableGrid slots={data.timetable} />
          </div>
        </Card>
      )}
    </AppShell>
  );
}
