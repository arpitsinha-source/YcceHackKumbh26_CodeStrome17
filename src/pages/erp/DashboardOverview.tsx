import { Link } from 'react-router-dom';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
  CartesianGrid,
  Cell,
} from 'recharts';
import {
  Fingerprint,
  CalendarClock,
  ClipboardList,
  CreditCard,
  Award,
  Bell,
  AlertTriangle,
  Users,
  CalendarOff,
  ShieldCheck,
  ArrowRight,
  FileBadge,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useCampusData } from '@/context/CampusDataContext';
import { computeAttendanceStats, groupAttendanceBySubject } from '@/lib/attendance';
import { ROLE_LABELS } from '@/config/ycce';
import { AlertBanner, GlassCard, PageHeader, StatCard, StatusBadge } from '@/components/ui/Primitives';
import { formatCurrencyINR, formatDate } from '@/lib/utils';

export function DashboardOverview() {
  const { user } = useAuth();
  const {
    attendance,
    attendanceThreshold,
    timetable,
    assignments,
    fees,
    results,
    notices,
    leaves,
    proposals,
    certificates,
    auditLogs,
    drives,
  } = useCampusData();

  if (!user) return null;

  const overallAtt = computeAttendanceStats(attendance, attendanceThreshold);
  const bySubject = groupAttendanceBySubject(attendance, attendanceThreshold);
  const shortageSubjects = bySubject.filter((s) => s.status === 'shortage');
  const pendingFees = fees.reduce((sum, f) => sum + Math.max(0, f.total_amount - f.paid_amount), 0);
  const pendingLeaves = leaves.filter((l) => l.status === 'pending').length;
  const pendingProposals = proposals.filter((p) => p.status === 'pending').length;
  const pendingCerts = certificates.filter((c) => c.status === 'pending').length;

  // Today's weekday (clamp Sun=7 -> Mon=1 for preview)
  const rawDay = new Date().getDay();
  const todayId = rawDay === 0 ? 1 : rawDay;
  const todaysClasses = timetable.filter((t) => t.day_of_week === todayId);

  const avgSgpa = (() => {
    const pub = results.filter((r) => r.is_published);
    const totalCred = pub.reduce((s, r) => s + r.credits, 0);
    if (!totalCred) return '—';
    const weighted = pub.reduce((s, r) => s + r.credits * r.grade_points, 0);
    return (weighted / totalCred).toFixed(2);
  })();

  const chartData = bySubject.map((s) => ({
    subject: s.subject_code,
    percent: s.percentage,
    status: s.status,
  }));

  return (
    <div>
      <PageHeader
        eyebrow={`${ROLE_LABELS[user.role]} Dashboard`}
        title={`Welcome, ${user.full_name.split(' (')[0]}`}
        description={
          user.role === 'student'
            ? `${user.enrollment_no ?? ''} • ${user.branch_code ?? 'CT'} Year ${user.year_of_study ?? 3} Div ${user.division ?? 'A'} Batch ${user.batch_code ?? 'A1'}`
            : user.role === 'parent'
            ? 'Viewing explicitly linked verified student academic records.'
            : `${user.department_name ?? 'Central Administration'} • Live operational overview`
        }
        actions={
          <Link to="/erp/reports" className="btn-secondary text-xs">
            Export Reports <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        }
      />

      {/* Shortage alert banner for student/parent/HOD */}
      {shortageSubjects.length > 0 && ['student', 'parent', 'hod'].includes(user.role) && (
        <AlertBanner
          tone="danger"
          title={`Attendance Warning — ${shortageSubjects.length} Subject(s) Below ${attendanceThreshold}%`}
          className="mb-6"
        >
          {shortageSubjects
            .map(
              (s) =>
                `${s.subject_code} (${s.percentage}% — attend ${s.classesNeededToReachThreshold} more class(es))`
            )
            .join(' • ')}{' '}
          <Link to="/erp/attendance" className="font-bold underline">
            Open Shortage Tracker →
          </Link>
        </AlertBanner>
      )}

      {/* Role-specific KPI Row */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Overall Attendance"
          value={`${overallAtt.percentage}%`}
          hint={`${overallAtt.attended}/${overallAtt.total} sessions (Min ${attendanceThreshold}%)`}
          icon={<Fingerprint className="h-5 w-5" />}
          tone={overallAtt.status === 'shortage' ? 'rose' : overallAtt.status === 'warning' ? 'amber' : 'emerald'}
        />
        {(user.role === 'student' || user.role === 'parent') && (
          <>
            <StatCard
              label="Academic CGPA"
              value={avgSgpa}
              hint={`${results.filter((r) => r.is_published).length} published subjects`}
              icon={<Award className="h-5 w-5" />}
              tone="blue"
            />
            <StatCard
              label="Pending Fees"
              value={formatCurrencyINR(pendingFees)}
              hint={pendingFees > 0 ? 'Payment due' : 'All settled'}
              icon={<CreditCard className="h-5 w-5" />}
              tone={pendingFees > 0 ? 'amber' : 'emerald'}
            />
            <StatCard
              label="Active Assignments"
              value={assignments.length}
              hint="Check upcoming deadlines"
              icon={<ClipboardList className="h-5 w-5" />}
              tone="blue"
            />
          </>
        )}
        {user.role === 'faculty' && (
          <>
            <StatCard
              label="Today's Lectures"
              value={todaysClasses.length}
              hint="09:00–17:00 schedule"
              icon={<CalendarClock className="h-5 w-5" />}
              tone="blue"
            />
            <StatCard
              label="Leave Requests"
              value={pendingLeaves}
              hint="Awaiting HOD approval"
              icon={<CalendarOff className="h-5 w-5" />}
              tone="amber"
            />
            <StatCard
              label="Assignments Posted"
              value={assignments.length}
              hint="Ready for grading"
              icon={<ClipboardList className="h-5 w-5" />}
              tone="emerald"
            />
          </>
        )}
        {['hod', 'department_admin', 'super_admin'].includes(user.role) && (
          <>
            <StatCard
              label="Pending Leaves"
              value={pendingLeaves}
              hint={`${pendingProposals} AI timetable proposal(s)`}
              icon={<CalendarOff className="h-5 w-5" />}
              tone="amber"
            />
            <StatCard
              label="Pending Certificates"
              value={pendingCerts}
              hint="Require authorization"
              icon={<FileBadge className="h-5 w-5" />}
              tone="blue"
            />
            <StatCard
              label="Audit Log Events"
              value={auditLogs.length}
              hint={`${drives.length} placement drive(s)`}
              icon={<ShieldCheck className="h-5 w-5" />}
              tone="slate"
            />
          </>
        )}
      </div>

      {/* Main Analytics + Today's Timetable */}
      <div className="mt-6 grid gap-6 lg:grid-cols-12">
        <GlassCard className="lg:col-span-7">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="font-display text-lg font-bold text-ycce-navy">
                Subject-wise Attendance vs {attendanceThreshold}% Threshold
              </h2>
              <p className="text-xs text-slate-500">Live calculation from authorized attendance records</p>
            </div>
            <Link to="/erp/attendance" className="text-xs font-semibold text-ycce-royal hover:underline">
              Details →
            </Link>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 10, right: 12, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="subject" tick={{ fontSize: 12, fill: '#475569' }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 12, fill: '#475569' }} unit="%" />
                <Tooltip
                  formatter={(v: number) => [`${v}%`, 'Attendance']}
                  contentStyle={{ borderRadius: 12, borderColor: '#E2E8F0', fontSize: 12 }}
                />
                <ReferenceLine y={attendanceThreshold} stroke="#E11D48" strokeDasharray="4 4" label={{ value: `${attendanceThreshold}%`, fill: '#E11D48', fontSize: 11 }} />
                <Bar dataKey="percent" radius={[8, 8, 0, 0]}>
                  {chartData.map((entry) => (
                    <Cell
                      key={entry.subject}
                      fill={
                        entry.status === 'shortage'
                          ? '#E11D48'
                          : entry.status === 'warning'
                          ? '#D97706'
                          : '#1B4F8A'
                      }
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </GlassCard>

        <GlassCard className="lg:col-span-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-ycce-navy">Today&apos;s Timetable</h2>
            <Link to="/erp/timetable" className="text-xs font-semibold text-ycce-royal hover:underline">
              Full Week →
            </Link>
          </div>
          {todaysClasses.length === 0 ? (
            <p className="rounded-xl bg-slate-50 p-4 text-xs text-slate-500">
              No lectures scheduled for today in your filtered view.
            </p>
          ) : (
            <div className="space-y-2.5">
              {todaysClasses.map((slot) => (
                <div key={slot.id} className="flex items-start justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50/80 p-3">
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-ycce-royal">
                      {slot.start_time} – {slot.end_time} • {slot.room_code}
                    </p>
                    <p className="truncate text-sm font-semibold text-ycce-navy">
                      {slot.subject_code}: {slot.subject_name}
                    </p>
                    <p className="truncate text-[11px] text-slate-500">
                      {slot.substitute_faculty_name
                        ? `Sub: ${slot.substitute_faculty_name}`
                        : slot.faculty_name}
                    </p>
                  </div>
                  <StatusBadge status={slot.status} />
                </div>
              ))}
            </div>
          )}
        </GlassCard>
      </div>

      {/* Notices & Quick Actions */}
      <div className="mt-6 grid gap-6 lg:grid-cols-12">
        <GlassCard className="lg:col-span-7">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="flex items-center gap-2 font-display text-lg font-bold text-ycce-navy">
              <Bell className="h-5 w-5 text-ycce-royal" /> Recent Notices & Alerts
            </h2>
            <Link to="/erp/notices" className="text-xs font-semibold text-ycce-royal hover:underline">
              Manage →
            </Link>
          </div>
          <div className="space-y-3">
            {notices.slice(0, 4).map((n) => (
              <div key={n.id} className="rounded-xl border border-slate-100 bg-white p-3.5">
                <div className="flex items-center justify-between text-[11px] text-slate-500">
                  <span className="font-bold uppercase text-ycce-royal">{n.category.replace(/_/g, ' ')}</span>
                  <span>{formatDate(n.created_at)}</span>
                </div>
                <p className="mt-1 text-sm font-semibold text-ycce-navy">{n.title}</p>
                <p className="mt-0.5 line-clamp-2 text-xs text-slate-600">{n.body}</p>
              </div>
            ))}
          </div>
        </GlassCard>

        <GlassCard className="lg:col-span-5">
          <h2 className="font-display text-lg font-bold text-ycce-navy">Quick Actions</h2>
          <div className="mt-4 grid grid-cols-2 gap-2.5">
            {[
              { to: '/erp/attendance', label: 'Mark / View Attendance', icon: Fingerprint },
              { to: '/erp/timetable', label: 'Live Timetable', icon: CalendarClock },
              { to: '/erp/assignments', label: 'Assignments', icon: ClipboardList },
              { to: '/erp/results', label: 'Results & SGPA', icon: Award },
              { to: '/erp/fees', label: 'Fees & Receipts', icon: CreditCard },
              { to: '/erp/ai-assistant', label: 'AI Assistant', icon: Users },
            ].map((act) => {
              const Icon = act.icon;
              return (
                <Link
                  key={act.to}
                  to={act.to}
                  className="flex flex-col gap-2 rounded-xl border border-slate-200 bg-white p-3.5 text-xs font-semibold text-ycce-navy transition hover:border-ycce-royal hover:bg-blue-50"
                >
                  <Icon className="h-4 w-4 text-ycce-royal" />
                  <span>{act.label}</span>
                </Link>
              );
            })}
          </div>
          {shortageSubjects.length > 0 && (
            <div className="mt-4 flex items-center gap-2 rounded-xl bg-rose-50 px-3 py-2 text-xs text-rose-800">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              <span>{shortageSubjects.length} subject(s) currently below {attendanceThreshold}%.</span>
            </div>
          )}
        </GlassCard>
      </div>
    </div>
  );
}
