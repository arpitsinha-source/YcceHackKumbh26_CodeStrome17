import { Download, FileSpreadsheet, Printer } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useCampusData } from '@/context/CampusDataContext';
import { groupAttendanceBySubject } from '@/lib/attendance';
import { downloadCsv, openPrintableReport } from '@/lib/exports';
import { DAYS_OF_WEEK } from '@/config/ycce';
import { GlassCard, PageHeader } from '@/components/ui/Primitives';
import { formatCurrencyINR } from '@/lib/utils';

export function ReportsPage() {
  const { user } = useAuth();
  const { attendance, attendanceThreshold, results, fees, timetable, facultyPool } = useCampusData();

  if (!user) return null;
  const subjects = groupAttendanceBySubject(attendance, attendanceThreshold);

  const reports = [
    {
      id: 'attendance',
      title: 'Attendance & 75% Shortage Report',
      desc: 'Subject-wise attendance totals, percentages, shortage alerts, and classes required.',
      headers: ['Subject Code', 'Subject Name', 'Attended', 'Total', 'Percentage', 'Status', 'Classes Needed'],
      rows: subjects.map((s) => [
        s.subject_code, s.subject_name, s.attended, s.total, `${s.percentage}%`, s.status, s.classesNeededToReachThreshold,
      ]),
    },
    {
      id: 'academic',
      title: 'Academic Results Report',
      desc: 'Semester-wise internal, external, total marks, grades, and backlog status.',
      headers: ['Sem', 'Subject Code', 'Subject Name', 'Internal', 'External', 'Total', 'Grade', 'Backlog'],
      rows: results.map((r) => [
        r.semester, r.subject_code, r.subject_name, r.internal_marks, r.external_marks, r.total_marks, r.grade, r.is_backlog ? 'Yes' : 'No',
      ]),
    },
    {
      id: 'fees',
      title: 'Fee & Payment Status Report',
      desc: 'Semester fee totals, verified payments, pending balances, and receipt references.',
      headers: ['Semester', 'Fee Title', 'Total', 'Paid', 'Status', 'Receipt No'],
      rows: fees.map((f) => [
        f.semester, f.title, formatCurrencyINR(f.total_amount), formatCurrencyINR(f.paid_amount), f.status, f.receipt_no ?? '—',
      ]),
    },
    {
      id: 'timetable',
      title: 'Timetable Schedule Report',
      desc: 'Branch-wise 09:00–17:00 schedule including active substitute faculty assignments.',
      headers: ['Day', 'Time', 'Subject', 'Faculty', 'Room', 'Status'],
      rows: timetable.map((t) => [
        DAYS_OF_WEEK.find((d) => d.id === t.day_of_week)?.label ?? t.day_of_week,
        `${t.start_time}-${t.end_time}`,
        `${t.subject_code} ${t.subject_name}`,
        t.substitute_faculty_name || t.faculty_name,
        t.room_code,
        t.status,
      ]),
    },
    {
      id: 'workload',
      title: 'Faculty Workload Report',
      desc: 'Weekly scheduled lecture/lab hours versus configured max weekly hours.',
      headers: ['Faculty', 'Department', 'Assigned Slots', 'Max Weekly Hours', 'Utilization'],
      rows: facultyPool.map((f) => {
        const count = timetable.filter((t) => (t.substitute_faculty_id || t.faculty_id) === f.id).length;
        return [f.name, f.department_code, count, f.max_weekly_hours, `${Math.round((count / f.max_weekly_hours) * 100)}%`];
      }),
    },
  ];

  return (
    <div>
      <PageHeader
        eyebrow="Analytics & Exports"
        title="Printable Reports & Data Exports"
        description="Export real authorized records as CSV spreadsheets or print-ready PDF documents."
      />
      <div className="grid gap-5 md:grid-cols-2">
        {reports.map((rep) => (
          <GlassCard key={rep.id} className="flex flex-col justify-between gap-4">
            <div>
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-ycce-royal">
                <FileSpreadsheet className="h-5 w-5" />
              </div>
              <h3 className="mt-3 font-display text-lg font-bold text-ycce-navy">{rep.title}</h3>
              <p className="mt-1 text-xs text-slate-600">{rep.desc}</p>
              <p className="mt-2 text-[11px] font-semibold text-slate-400">{rep.rows.length} record(s) ready</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() =>
                  openPrintableReport({
                    title: rep.title,
                    subtitle: `Exported by ${user.full_name} (${user.role})`,
                    headers: rep.headers,
                    rows: rep.rows,
                  })
                }
                className="btn-primary py-2 text-xs"
              >
                <Printer className="h-3.5 w-3.5" /> Print / Save PDF
              </button>
              <button
                type="button"
                onClick={() => downloadCsv(`campusflow-${rep.id}.csv`, rep.headers, rep.rows)}
                className="btn-secondary py-2 text-xs"
              >
                <Download className="h-3.5 w-3.5" /> Export CSV
              </button>
            </div>
          </GlassCard>
        ))}
      </div>
    </div>
  );
}
