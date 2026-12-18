'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import {
  LayoutDashboard,
  BookOpen,
  UserCheck,
  Rocket,
  FileText,
  Calendar,
  Award,
  AlertTriangle,
  Plus,
  CheckCircle2,
  Briefcase,
  Code2,
  Trophy,
  Megaphone,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { useAuth, roleDashboardPath } from '@/context/AuthContext';
import { apiFetch } from '@/lib/api';
import { useToast } from '@/components/ui/Toast';
import { AppShell, NavItem } from '@/components/layout/AppShell';
import {
  Badge,
  Button,
  Card,
  CardHeader,
  DashboardSkeleton,
  EmptyState,
  Input,
  Select,
  StatCard,
} from '@/components/ui/primitives';
import { TimetableGrid, TimetableSlotItem } from '@/components/timetable/TimetableGrid';

interface StudentDashboardData {
  student: {
    id: string;
    rollNumber: string;
    prn: string;
    currentSemester: number;
    section: string;
    cgpa: number;
    attendancePct: number;
    activeBacklogs: number;
    coCurricularCredits: number;
    internshipReadyPct: number;
    placementReadyPct: number;
    user: { fullName: string; email: string };
    department: { code: string; name: string };
    attendance: Array<{
      id: string;
      classesHeld: number;
      classesAttended: number;
      percentage: number;
      subject: { code: string; name: string };
    }>;
    marks: Array<{
      id: string;
      mse1: number;
      mse2: number;
      teacherAssess: number;
      internalTotal: number;
      endSemMarks: number | null;
      totalMarks: number | null;
      isBacklog: boolean;
      subject: { code: string; name: string };
    }>;
    academicRecords: Array<{
      semesterNumber: number;
      sgpa: number;
      cgpa: number;
      creditsEarned: number;
      backlogsCount: number;
    }>;
    mentorMeetings: Array<{
      id: string;
      scheduledAt: string;
      status: string;
      mode: string;
      agenda: string;
      discussionLog?: string;
      outcomeSummary?: string;
    }>;
    actionPlans: Array<{
      id: string;
      title: string;
      description: string;
      category: string;
      dueDate: string;
      status: string;
      followUpNotes?: string;
    }>;
    skills: Array<{ id: string; name: string; category: string; proficiency: number; verified: boolean }>;
    certifications: Array<{ id: string; title: string; issuer: string; issueDate: string; credits: number }>;
    projects: Array<{ id: string; title: string; description: string; techStack: string[]; status: string }>;
    hackathons: Array<{ id: string; eventName: string; organizer: string; achievement: string; projectName: string; eventDate: string }>;
    clubActivities: Array<{ id: string; clubName: string; role: string; hoursSpent: number; credits: number }>;
    growthPlans: Array<{ targetCgpa: number; targetSkills: string[]; internshipGoal: string; progressPct: number; notes?: string }>;
    achievements: Array<{ id: string; title: string; category: string; description: string }>;
    grievances: Array<{ id: string; ticketNumber: string; category: string; subject: string; priority: string; status: string; slaDeadline: string; resolution?: string }>;
    leaveRequests: Array<{ id: string; requestCode: string; type: string; title: string; status: string; reviewerNote?: string; createdAt: string }>;
  };
  assignedMentor: {
    faculty: {
      employeeCode: string;
      designation: string;
      specialization: string;
      user: { fullName: string; email: string };
      department: { code: string };
    };
  } | null;
  latestRisk: {
    score: number;
    level: 'LOW' | 'MEDIUM' | 'HIGH';
    reasons: string[];
  } | null;
  timetable: TimetableSlotItem[];
}

interface AnnouncementItem {
  id: string;
  title: string;
  content: string;
  isPinned: boolean;
  createdAt: string;
  author: { fullName: string };
}

export default function StudentDashboardPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const { toast } = useToast();

  const [tab, setTab] = useState('overview');
  const [data, setData] = useState<StudentDashboardData | null>(null);
  const [announcements, setAnnouncements] = useState<AnnouncementItem[]>([]);
  const [loading, setLoading] = useState(true);

  // Forms
  const [skillForm, setSkillForm] = useState({ name: '', category: 'PROGRAMMING', proficiency: 80 });
  const [certForm, setCertForm] = useState({ title: '', issuer: '', issueDate: '2026-10-01', credits: 2 });
  const [projForm, setProjForm] = useState({ title: '', description: '', techStack: 'React, Node.js' });
  const [hackForm, setHackForm] = useState({
    eventName: '',
    organizer: '',
    role: 'Developer',
    achievement: 'PARTICIPANT',
    eventDate: '2026-11-15',
    projectName: '',
  });
  const [clubForm, setClubForm] = useState({ clubName: '', role: 'Member', hoursSpent: 15, credits: 1, activityDate: '2026-10-10' });
  const [grievanceForm, setGrievanceForm] = useState({ category: 'ACADEMIC', subject: '', description: '', priority: 'MEDIUM' });
  const [serviceForm, setServiceForm] = useState({ type: 'BONAFIDE', title: '', reason: '', fromDate: '', toDate: '' });

  const loadData = useCallback(async () => {
    try {
      const [dash, ann] = await Promise.all([
        apiFetch<StudentDashboardData>('/student/dashboard'),
        apiFetch<{ announcements: AnnouncementItem[] }>('/notifications/announcements'),
      ]);
      setData(dash);
      setAnnouncements(ann.announcements);
    } catch (err) {
      toast({
        title: 'Failed to load student dashboard',
        description: err instanceof Error ? err.message : 'Error',
        variant: 'error',
      });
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
    if (user.roleType !== 'STUDENT') {
      router.replace(roleDashboardPath(user.roleType));
      return;
    }
    loadData();
  }, [user, authLoading, router, loadData]);

  const submitForm = async (url: string, body: unknown, msg: string, reset?: () => void) => {
    try {
      await apiFetch(url, { method: 'POST', body: JSON.stringify(body) });
      toast({ title: msg, variant: 'success' });
      reset?.();
      loadData();
    } catch (err) {
      toast({ title: 'Submission error', description: err instanceof Error ? err.message : 'Error', variant: 'error' });
    }
  };

  if (authLoading || loading || !data) {
    return (
      <div className="p-6 max-w-7xl mx-auto">
        <DashboardSkeleton />
      </div>
    );
  }

  const s = data.student;
  const navItems: NavItem[] = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'academics', label: 'Academics & Marks', icon: BookOpen },
    { id: 'mentor', label: 'Mentor & Meetings', icon: UserCheck, badge: s.actionPlans.length },
    { id: 'development', label: 'Holistic Development', icon: Rocket },
    { id: 'governance', label: 'Campus Services', icon: FileText, badge: s.grievances.length + s.leaveRequests.length },
    { id: 'timetable', label: 'Class Timetable', icon: Calendar },
  ];

  const cgpaChartData = s.academicRecords.map((r) => ({
    sem: `Sem ${r.semesterNumber}`,
    SGPA: r.sgpa,
    CGPA: r.cgpa,
  }));

  const marksChartData = s.marks.map((m) => ({
    subject: m.subject.code,
    Internal: m.internalTotal,
    Total: m.totalMarks ?? m.internalTotal,
  }));

  const riskBadgeVariant =
    data.latestRisk?.level === 'HIGH'
      ? 'danger'
      : data.latestRisk?.level === 'MEDIUM'
        ? 'warning'
        : 'success';

  return (
    <AppShell
      navItems={navItems}
      activeTab={tab}
      onTabChange={setTab}
      title={`Welcome, ${s.user.fullName}`}
      subtitle={`Roll ${s.rollNumber} · ${s.department.code} Sem ${s.currentSemester} Sec ${s.section} · PRN ${s.prn}`}
      headerActions={
        <Badge variant={riskBadgeVariant}>
          Risk: {data.latestRisk?.level ?? 'LOW'} ({data.latestRisk?.score ?? 0}/100)
        </Badge>
      }
    >
      {tab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard
              label="Overall Attendance"
              value={`${s.attendancePct}%`}
              hint={s.attendancePct < 75 ? 'Below 75% threshold' : 'Meets YCCE requirement'}
              icon={CheckCircle2}
              accent={s.attendancePct < 75 ? 'rose' : 'emerald'}
            />
            <StatCard
              label="Cumulative CGPA"
              value={s.cgpa.toFixed(2)}
              hint={`Active Backlogs: ${s.activeBacklogs}`}
              icon={Award}
              accent="blue"
            />
            <StatCard
              label="Placement Readiness"
              value={`${s.placementReadyPct}%`}
              hint={`Internship Readiness: ${s.internshipReadyPct}%`}
              icon={Briefcase}
              accent="violet"
            />
            <StatCard
              label="Co-Curricular Credits"
              value={s.coCurricularCredits}
              hint={`${s.certifications.length} certs · ${s.hackathons.length} hackathons`}
              icon={Trophy}
              accent="amber"
            />
          </div>

          {data.latestRisk && data.latestRisk.level !== 'LOW' && (
            <Card className="p-4 border-rose-300 dark:border-rose-900 bg-rose-50/50 dark:bg-rose-950/20">
              <div className="flex items-start gap-3">
                <AlertTriangle className="h-5 w-5 text-rose-500 shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-semibold text-rose-700 dark:text-rose-300">
                    Early-Warning Risk Advisory ({data.latestRisk.level} · Score {data.latestRisk.score}/100)
                  </p>
                  <ul className="mt-1 space-y-0.5 text-xs text-rose-600 dark:text-rose-300/90 list-disc list-inside">
                    {data.latestRisk.reasons.map((r, i) => (
                      <li key={i}>{r}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </Card>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <Card>
              <CardHeader title="Semester-wise SGPA & CGPA Growth" description="Verified academic progression" />
              <div className="p-4 h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={cgpaChartData}>
                    <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.15} />
                    <XAxis dataKey="sem" fontSize={11} />
                    <YAxis domain={[0, 10]} fontSize={11} />
                    <Tooltip />
                    <Area type="monotone" dataKey="SGPA" stroke="#3b82f6" fill="#3b82f6" fillOpacity={0.2} />
                    <Area type="monotone" dataKey="CGPA" stroke="#10b981" fill="#10b981" fillOpacity={0.15} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </Card>

            <Card>
              <CardHeader title="Subject Internal & Total Marks" description="Current semester evaluation" />
              <div className="p-4 h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={marksChartData}>
                    <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.15} />
                    <XAxis dataKey="subject" fontSize={11} />
                    <YAxis domain={[0, 100]} fontSize={11} />
                    <Tooltip />
                    <Bar dataKey="Internal" fill="#6366f1" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="Total" fill="#0ea5e9" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <Card className="lg:col-span-1">
              <CardHeader title="Assigned Faculty Mentor" />
              <div className="p-4 space-y-2 text-xs">
                {data.assignedMentor ? (
                  <>
                    <p className="text-sm font-bold">{data.assignedMentor.faculty.user.fullName}</p>
                    <p className="text-slate-500 dark:text-zinc-400">
                      {data.assignedMentor.faculty.designation} · {data.assignedMentor.faculty.department.code}
                    </p>
                    <p className="text-slate-500 dark:text-zinc-400">
                      Specialization: {data.assignedMentor.faculty.specialization}
                    </p>
                    <p className="text-blue-600 dark:text-blue-400">{data.assignedMentor.faculty.user.email}</p>
                  </>
                ) : (
                  <p className="text-slate-500">Pending mentor allocation.</p>
                )}
              </div>
            </Card>

            <Card className="lg:col-span-2">
              <CardHeader title="Institutional Announcements" description="Live campus & department notices" />
              <div className="p-4 space-y-2.5 max-h-56 overflow-y-auto">
                {announcements.map((a) => (
                  <div
                    key={a.id}
                    className="p-3 rounded-lg border border-slate-100 dark:border-zinc-800 bg-slate-50/70 dark:bg-zinc-900/50"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold flex items-center gap-1.5">
                        <Megaphone className="h-3.5 w-3.5 text-blue-500" />
                        {a.title}
                      </span>
                      {a.isPinned && <Badge variant="info">Pinned</Badge>}
                    </div>
                    <p className="text-xs text-slate-600 dark:text-zinc-400 mt-1">{a.content}</p>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        </div>
      )}

      {tab === 'academics' && (
        <div className="space-y-6">
          <Card>
            <CardHeader title="Subject-wise Attendance & Internal Examination Marks" />
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-slate-50 dark:bg-zinc-900 border-b border-slate-200 dark:border-zinc-800">
                  <tr>
                    <th className="p-3 text-left">Subject</th>
                    <th className="p-3 text-left">Attendance</th>
                    <th className="p-3 text-left">MSE-1 (15)</th>
                    <th className="p-3 text-left">MSE-2 (15)</th>
                    <th className="p-3 text-left">TA (10)</th>
                    <th className="p-3 text-left">Internal (40)</th>
                    <th className="p-3 text-left">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-zinc-800">
                  {s.marks.map((m) => {
                    const att = s.attendance.find((a) => a.subject.code === m.subject.code);
                    return (
                      <tr key={m.id}>
                        <td className="p-3 font-medium">
                          {m.subject.code} — {m.subject.name}
                        </td>
                        <td className="p-3">
                          <Badge variant={(att?.percentage ?? 100) < 75 ? 'danger' : 'success'}>
                            {att ? `${att.classesAttended}/${att.classesHeld} (${att.percentage}%)` : 'N/A'}
                          </Badge>
                        </td>
                        <td className="p-3">{m.mse1}</td>
                        <td className="p-3">{m.mse2}</td>
                        <td className="p-3">{m.teacherAssess}</td>
                        <td className="p-3 font-bold">{m.internalTotal} / 40</td>
                        <td className="p-3">
                          <Badge variant={m.isBacklog ? 'danger' : 'success'}>
                            {m.isBacklog ? 'Backlog Risk' : 'Clear'}
                          </Badge>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}

      {tab === 'mentor' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader title="Mentor Meeting History" description="Scheduled & completed mentorship sessions" />
            <div className="p-4 space-y-3">
              {s.mentorMeetings.length === 0 ? (
                <EmptyState icon={UserCheck} title="No meetings logged" description="Your mentor will schedule sessions here." />
              ) : (
                s.mentorMeetings.map((m) => (
                  <div key={m.id} className="p-3 rounded-lg border border-slate-200 dark:border-zinc-800 text-xs space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold">{m.agenda}</span>
                      <Badge variant={m.status === 'COMPLETED' ? 'success' : 'info'}>{m.status}</Badge>
                    </div>
                    <p className="text-slate-500">{new Date(m.scheduledAt).toLocaleString()} · {m.mode}</p>
                    {m.outcomeSummary && <p className="text-emerald-600 dark:text-emerald-400">Outcome: {m.outcomeSummary}</p>}
                  </div>
                ))
              )}
            </div>
          </Card>

          <Card>
            <CardHeader title="Mentor Action Plans & Follow-ups" />
            <div className="p-4 space-y-3">
              {s.actionPlans.length === 0 ? (
                <EmptyState icon={CheckCircle2} title="No active action plans" description="Action plans assigned by your mentor appear here." />
              ) : (
                s.actionPlans.map((p) => (
                  <div key={p.id} className="p-3 rounded-lg border border-slate-200 dark:border-zinc-800 text-xs space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold">{p.title}</span>
                      <Badge variant={p.status === 'COMPLETED' ? 'success' : p.status === 'ESCALATED' ? 'danger' : 'warning'}>
                        {p.status}
                      </Badge>
                    </div>
                    <p className="text-slate-600 dark:text-zinc-400">{p.description}</p>
                    <p className="text-[11px] text-slate-500">Due: {new Date(p.dueDate).toLocaleDateString()} · {p.category}</p>
                  </div>
                ))
              )}
            </div>
          </Card>
        </div>
      )}

      {tab === 'development' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Skills Tracker */}
            <Card>
              <CardHeader title="Skills Tracker" description="Verified & self-assessed competencies" />
              <div className="p-4 space-y-4">
                <div className="space-y-2">
                  {s.skills.map((sk) => (
                    <div key={sk.id} className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="font-medium">{sk.name} <span className="text-slate-400">({sk.category})</span></span>
                        <span className="font-semibold">{sk.proficiency}%</span>
                      </div>
                      <div className="h-2 rounded-full bg-slate-100 dark:bg-zinc-800 overflow-hidden">
                        <div className="h-full bg-blue-600 rounded-full" style={{ width: `${sk.proficiency}%` }} />
                      </div>
                    </div>
                  ))}
                </div>
                <form
                  className="grid grid-cols-1 sm:grid-cols-4 gap-2 pt-3 border-t border-slate-100 dark:border-zinc-800"
                  onSubmit={(e) => {
                    e.preventDefault();
                    submitForm('/student/skills', skillForm, 'Skill added', () =>
                      setSkillForm({ name: '', category: 'PROGRAMMING', proficiency: 80 })
                    );
                  }}
                >
                  <Input
                    placeholder="Skill name"
                    value={skillForm.name}
                    onChange={(e) => setSkillForm({ ...skillForm, name: e.target.value })}
                    required
                    className="sm:col-span-2"
                  />
                  <Select
                    value={skillForm.category}
                    onChange={(e) => setSkillForm({ ...skillForm, category: e.target.value })}
                  >
                    <option value="PROGRAMMING">Coding</option>
                    <option value="CLOUD">Cloud</option>
                    <option value="AI_ML">AI/ML</option>
                    <option value="CORE">Core</option>
                    <option value="SOFT_SKILL">Soft Skill</option>
                  </Select>
                  <Button type="submit" size="sm"><Plus className="h-3.5 w-3.5" /> Add</Button>
                </form>
              </div>
            </Card>

            {/* Certifications */}
            <Card>
              <CardHeader title="Certifications & Credits" description="NPTEL, AWS, Coursera & industry credentials" />
              <div className="p-4 space-y-3">
                {s.certifications.map((c) => (
                  <div key={c.id} className="p-2.5 rounded-lg border border-slate-200 dark:border-zinc-800 flex justify-between items-center text-xs">
                    <div>
                      <p className="font-semibold">{c.title}</p>
                      <p className="text-slate-500">{c.issuer} · {new Date(c.issueDate).toLocaleDateString()}</p>
                    </div>
                    <Badge variant="success">+{c.credits} Credits</Badge>
                  </div>
                ))}
                <form
                  className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-3 border-t border-slate-100 dark:border-zinc-800"
                  onSubmit={(e) => {
                    e.preventDefault();
                    submitForm('/student/certifications', certForm, 'Certification added', () =>
                      setCertForm({ title: '', issuer: '', issueDate: '2026-10-01', credits: 2 })
                    );
                  }}
                >
                  <Input
                    placeholder="Certificate title"
                    value={certForm.title}
                    onChange={(e) => setCertForm({ ...certForm, title: e.target.value })}
                    required
                  />
                  <Input
                    placeholder="Issuer"
                    value={certForm.issuer}
                    onChange={(e) => setCertForm({ ...certForm, issuer: e.target.value })}
                    required
                  />
                  <Button type="submit" size="sm"><Plus className="h-3.5 w-3.5" /> Add Cert</Button>
                </form>
              </div>
            </Card>

            {/* Projects */}
            <Card>
              <CardHeader title="Project Portfolio" />
              <div className="p-4 space-y-3">
                {s.projects.map((p) => (
                  <div key={p.id} className="p-3 rounded-lg border border-slate-200 dark:border-zinc-800 text-xs">
                    <div className="flex justify-between items-center">
                      <span className="font-semibold flex items-center gap-1.5"><Code2 className="h-3.5 w-3.5 text-blue-500" /> {p.title}</span>
                      <Badge variant="info">{p.status}</Badge>
                    </div>
                    <p className="text-slate-500 mt-1">{p.description}</p>
                    <div className="flex flex-wrap gap-1 mt-2">
                      {p.techStack.map((t) => <Badge key={t}>{t}</Badge>)}
                    </div>
                  </div>
                ))}
                <form
                  className="space-y-2 pt-3 border-t border-slate-100 dark:border-zinc-800"
                  onSubmit={(e) => {
                    e.preventDefault();
                    submitForm(
                      '/student/projects',
                      { ...projForm, techStack: projForm.techStack.split(',').map((x) => x.trim()).filter(Boolean) },
                      'Project saved',
                      () => setProjForm({ title: '', description: '', techStack: 'React, Node.js' })
                    );
                  }}
                >
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <Input placeholder="Project title" value={projForm.title} onChange={(e) => setProjForm({ ...projForm, title: e.target.value })} required />
                    <Input placeholder="Tech stack (comma separated)" value={projForm.techStack} onChange={(e) => setProjForm({ ...projForm, techStack: e.target.value })} required />
                  </div>
                  <div className="flex gap-2">
                    <Input placeholder="Short description" value={projForm.description} onChange={(e) => setProjForm({ ...projForm, description: e.target.value })} required />
                    <Button type="submit" size="sm">Add</Button>
                  </div>
                </form>
              </div>
            </Card>

            {/* Hackathons & Clubs */}
            <Card>
              <CardHeader title="Hackathons & Club Participation" />
              <div className="p-4 space-y-3">
                {s.hackathons.map((h) => (
                  <div key={h.id} className="p-2.5 rounded-lg border border-slate-200 dark:border-zinc-800 flex justify-between items-center text-xs">
                    <div>
                      <p className="font-semibold">{h.eventName}</p>
                      <p className="text-slate-500">{h.projectName} · {h.organizer}</p>
                    </div>
                    <Badge variant="purple">{h.achievement}</Badge>
                  </div>
                ))}
                {s.clubActivities.map((c) => (
                  <div key={c.id} className="p-2.5 rounded-lg border border-slate-200 dark:border-zinc-800 flex justify-between items-center text-xs">
                    <div>
                      <p className="font-semibold">{c.clubName}</p>
                      <p className="text-slate-500">{c.role} · {c.hoursSpent} hrs</p>
                    </div>
                    <Badge variant="info">+{c.credits} Credits</Badge>
                  </div>
                ))}
                <form
                  className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-3 border-t border-slate-100 dark:border-zinc-800"
                  onSubmit={(e) => {
                    e.preventDefault();
                    submitForm('/student/hackathons', hackForm, 'Hackathon recorded', () =>
                      setHackForm({ eventName: '', organizer: '', role: 'Developer', achievement: 'PARTICIPANT', eventDate: '2026-11-15', projectName: '' })
                    );
                  }}
                >
                  <Input placeholder="Hackathon name" value={hackForm.eventName} onChange={(e) => setHackForm({ ...hackForm, eventName: e.target.value })} required />
                  <Input placeholder="Project built" value={hackForm.projectName} onChange={(e) => setHackForm({ ...hackForm, projectName: e.target.value })} required />
                  <Button type="submit" size="sm">Log Hackathon</Button>
                </form>
                <form
                  className="grid grid-cols-1 sm:grid-cols-3 gap-2"
                  onSubmit={(e) => {
                    e.preventDefault();
                    submitForm('/student/clubs', clubForm, 'Club activity recorded', () =>
                      setClubForm({ clubName: '', role: 'Member', hoursSpent: 15, credits: 1, activityDate: '2026-10-10' })
                    );
                  }}
                >
                  <Input placeholder="Club name" value={clubForm.clubName} onChange={(e) => setClubForm({ ...clubForm, clubName: e.target.value })} required />
                  <Input placeholder="Role" value={clubForm.role} onChange={(e) => setClubForm({ ...clubForm, role: e.target.value })} required />
                  <Button type="submit" size="sm" variant="outline">Log Club Activity</Button>
                </form>
              </div>
            </Card>
          </div>
        </div>
      )}

      {tab === 'governance' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader title="Leave, Medical Leave, Bonafide & NOC Requests" />
            <div className="p-4 space-y-4">
              <form
                className="space-y-2.5 p-3 rounded-xl bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800"
                onSubmit={(e) => {
                  e.preventDefault();
                  submitForm('/student/leave-requests', serviceForm, 'Service request submitted', () =>
                    setServiceForm({ type: 'BONAFIDE', title: '', reason: '', fromDate: '', toDate: '' })
                  );
                }}
              >
                <div className="grid grid-cols-2 gap-2">
                  <Select value={serviceForm.type} onChange={(e) => setServiceForm({ ...serviceForm, type: e.target.value })}>
                    <option value="BONAFIDE">Bonafide Certificate</option>
                    <option value="NOC">Internship / Training NOC</option>
                    <option value="LEAVE">Academic Leave</option>
                    <option value="MEDICAL_LEAVE">Medical Leave</option>
                  </Select>
                  <Input
                    placeholder="Request title"
                    value={serviceForm.title}
                    onChange={(e) => setServiceForm({ ...serviceForm, title: e.target.value })}
                    required
                  />
                </div>
                <Input
                  placeholder="Detailed reason / purpose"
                  value={serviceForm.reason}
                  onChange={(e) => setServiceForm({ ...serviceForm, reason: e.target.value })}
                  required
                />
                <Button type="submit" size="sm">Submit Request</Button>
              </form>

              <div className="space-y-2">
                {s.leaveRequests.map((req) => (
                  <div key={req.id} className="p-3 rounded-lg border border-slate-200 dark:border-zinc-800 text-xs">
                    <div className="flex justify-between items-center">
                      <span className="font-semibold">{req.requestCode} · {req.title}</span>
                      <Badge variant={req.status === 'APPROVED' ? 'success' : req.status === 'REJECTED' ? 'danger' : 'warning'}>
                        {req.status}
                      </Badge>
                    </div>
                    <p className="text-slate-500 mt-0.5">{req.type}</p>
                    {req.reviewerNote && <p className="text-blue-600 dark:text-blue-400 mt-1">Note: {req.reviewerNote}</p>}
                  </div>
                ))}
              </div>
            </div>
          </Card>

          <Card>
            <CardHeader title="Grievance Ticketing & SLA Tracker" />
            <div className="p-4 space-y-4">
              <form
                className="space-y-2.5 p-3 rounded-xl bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800"
                onSubmit={(e) => {
                  e.preventDefault();
                  submitForm('/student/grievances', grievanceForm, 'Grievance ticket opened', () =>
                    setGrievanceForm({ category: 'ACADEMIC', subject: '', description: '', priority: 'MEDIUM' })
                  );
                }}
              >
                <div className="grid grid-cols-2 gap-2">
                  <Select value={grievanceForm.category} onChange={(e) => setGrievanceForm({ ...grievanceForm, category: e.target.value })}>
                    <option value="ACADEMIC">Academic</option>
                    <option value="INFRASTRUCTURE">Infrastructure</option>
                    <option value="MENTORSHIP">Mentorship</option>
                    <option value="HOSTEL">Hostel</option>
                    <option value="EXAM">Examination</option>
                  </Select>
                  <Select value={grievanceForm.priority} onChange={(e) => setGrievanceForm({ ...grievanceForm, priority: e.target.value })}>
                    <option value="LOW">Low Priority</option>
                    <option value="MEDIUM">Medium Priority</option>
                    <option value="HIGH">High Priority (24h SLA)</option>
                    <option value="URGENT">Urgent (12h SLA)</option>
                  </Select>
                </div>
                <Input
                  placeholder="Grievance subject"
                  value={grievanceForm.subject}
                  onChange={(e) => setGrievanceForm({ ...grievanceForm, subject: e.target.value })}
                  required
                />
                <Input
                  placeholder="Detailed description (min 10 chars)"
                  value={grievanceForm.description}
                  onChange={(e) => setGrievanceForm({ ...grievanceForm, description: e.target.value })}
                  required
                />
                <Button type="submit" size="sm">Open Grievance Ticket</Button>
              </form>

              <div className="space-y-2">
                {s.grievances.map((g) => (
                  <div key={g.id} className="p-3 rounded-lg border border-slate-200 dark:border-zinc-800 text-xs">
                    <div className="flex justify-between items-center">
                      <span className="font-semibold">{g.ticketNumber} · {g.subject}</span>
                      <Badge variant={g.status === 'RESOLVED' ? 'success' : g.status === 'ESCALATED' ? 'danger' : 'info'}>
                        {g.status}
                      </Badge>
                    </div>
                    <p className="text-slate-500 mt-0.5">
                      {g.category} · Priority {g.priority} · SLA {new Date(g.slaDeadline).toLocaleString()}
                    </p>
                    {g.resolution && <p className="text-emerald-600 dark:text-emerald-400 mt-1">Resolution: {g.resolution}</p>}
                  </div>
                ))}
              </div>
            </div>
          </Card>
        </div>
      )}

      {tab === 'timetable' && (
        <Card>
          <CardHeader
            title={`Cohort Timetable — ${s.department.code} Sem ${s.currentSemester} Sec ${s.section}`}
            description="Auto-synchronized with live disruption recovery"
          />
          <div className="p-4">
            <TimetableGrid slots={data.timetable} />
          </div>
        </Card>
      )}
    </AppShell>
  );
}
