import { useMemo, useState, type FormEvent } from 'react';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { Award, Plus, Printer } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useCampusData } from '@/context/CampusDataContext';
import { openPrintableReport } from '@/lib/exports';
import { GlassCard, Modal, PageHeader, StatCard, StatusBadge } from '@/components/ui/Primitives';

export function ResultsPage() {
  const { user } = useAuth();
  const { results, upsertResult } = useCampusData();
  const [selectedSem, setSelectedSem] = useState<'all' | number>('all');
  const [entryOpen, setEntryOpen] = useState(false);

  const [form, setForm] = useState({
    semester: 5,
    subject_code: 'CT303',
    subject_name: 'Operating Systems',
    credits: 4,
    internal_marks: 32,
    external_marks: 48,
    is_published: true,
  });

  const isStaff = user && ['faculty', 'hod', 'department_admin', 'super_admin'].includes(user.role);
  const visible = useMemo(
    () => results.filter((r) => (isStaff || r.is_published) && (selectedSem === 'all' || r.semester === selectedSem)),
    [results, isStaff, selectedSem]
  );

  const semStats = useMemo(() => {
    const map = new Map<number, { creds: number; pts: number }>();
    for (const r of results.filter((x) => x.is_published)) {
      const cur = map.get(r.semester) ?? { creds: 0, pts: 0 };
      cur.creds += r.credits;
      cur.pts += r.credits * r.grade_points;
      map.set(r.semester, cur);
    }
    return Array.from(map.entries())
      .sort(([a], [b]) => a - b)
      .map(([sem, v]) => ({
        semester: `Sem ${sem}`,
        sgpa: Number((v.pts / Math.max(1, v.creds)).toFixed(2)),
      }));
  }, [results]);

  const cgpa = useMemo(() => {
    const pub = results.filter((r) => r.is_published);
    const totalCred = pub.reduce((s, r) => s + r.credits, 0);
    if (!totalCred) return '0.00';
    return (pub.reduce((s, r) => s + r.credits * r.grade_points, 0) / totalCred).toFixed(2);
  }, [results]);

  const backlogs = results.filter((r) => r.is_backlog).length;

  const handleEntry = (e: FormEvent) => {
    e.preventDefault();
    const total = form.internal_marks + form.external_marks;
    const grade =
      total >= 85 ? 'A+' : total >= 75 ? 'A' : total >= 65 ? 'B+' : total >= 55 ? 'B' : total >= 45 ? 'C' : 'F';
    const gp =
      grade === 'A+' ? 9.5 : grade === 'A' ? 9.0 : grade === 'B+' ? 8.0 : grade === 'B' ? 7.0 : grade === 'C' ? 6.0 : 0;
    upsertResult({
      student_id: 'demo-student-1',
      student_name: 'Aarav Kulkarni (Sample Student)',
      enrollment_no: 'YCCE-CT-SAMPLE-001',
      semester: form.semester,
      subject_code: form.subject_code,
      subject_name: form.subject_name,
      credits: form.credits,
      internal_marks: form.internal_marks,
      external_marks: form.external_marks,
      total_marks: total,
      max_marks: 100,
      grade,
      grade_points: gp,
      is_backlog: total < 45,
      is_published: form.is_published,
    });
    setEntryOpen(false);
  };

  const printMarksheet = () => {
    openPrintableReport({
      title: 'Semester Statement of Marks (Illustrative Layout)',
      subtitle: 'Yeshwantrao Chavan College of Engineering, Nagpur — Autonomous',
      meta: [
        { label: 'Student', value: user?.full_name ?? 'Student' },
        { label: 'CGPA', value: cgpa },
        { label: 'Active Backlogs', value: String(backlogs) },
      ],
      headers: ['Sem', 'Code', 'Subject', 'Credits', 'Internal', 'External', 'Total', 'Grade'],
      rows: visible.map((r) => [
        r.semester,
        r.subject_code,
        r.subject_name,
        r.credits,
        r.internal_marks,
        r.external_marks,
        `${r.total_marks}/${r.max_marks}`,
        r.grade,
      ]),
    });
  };

  return (
    <div>
      <PageHeader
        eyebrow="Examinations & Performance"
        title="Results & Academic Marksheet"
        description="Internal/external assessments, SGPA/CGPA progression, backlog monitoring, and printable marksheet."
        actions={
          <>
            <button type="button" onClick={printMarksheet} className="btn-secondary text-xs">
              <Printer className="h-3.5 w-3.5" /> Print Marksheet
            </button>
            {isStaff && (
              <button type="button" onClick={() => setEntryOpen(true)} className="btn-primary text-xs">
                <Plus className="h-3.5 w-3.5" /> Enter / Publish Marks
              </button>
            )}
          </>
        }
      />

      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <StatCard label="Cumulative GPA (CGPA)" value={cgpa} hint="Weighted by subject credits" icon={<Award className="h-5 w-5" />} tone="blue" />
        <StatCard label="Published Subjects" value={results.filter((r) => r.is_published).length} hint="Authorized by exam cell" icon={<Award className="h-5 w-5" />} tone="emerald" />
        <StatCard label="Active Backlogs" value={backlogs} hint={backlogs === 0 ? 'Clear standing' : 'Action required'} icon={<Award className="h-5 w-5" />} tone={backlogs === 0 ? 'emerald' : 'rose'} />
      </div>

      <div className="mb-6 grid gap-6 lg:grid-cols-12">
        <GlassCard className="lg:col-span-5">
          <h2 className="mb-3 font-display text-base font-bold text-ycce-navy">SGPA Trend</h2>
          <div className="h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={semStats}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="semester" tick={{ fontSize: 12 }} />
                <YAxis domain={[5, 10]} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Line type="monotone" dataKey="sgpa" stroke="#2563EB" strokeWidth={3} dot={{ r: 5 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </GlassCard>

        <GlassCard className="overflow-hidden p-0 lg:col-span-7">
          <div className="flex items-center justify-between border-b border-slate-100 p-4">
            <h2 className="font-display text-base font-bold text-ycce-navy">Subject-wise Marks</h2>
            <select
              value={selectedSem}
              onChange={(e) => setSelectedSem(e.target.value === 'all' ? 'all' : Number(e.target.value))}
              className="input-field w-36 py-1.5 text-xs"
            >
              <option value="all">All Semesters</option>
              {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => (
                <option key={s} value={s}>Semester {s}</option>
              ))}
            </select>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-[11px] uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-2.5">Sem</th>
                  <th className="px-4 py-2.5">Subject</th>
                  <th className="px-4 py-2.5">Int / Ext</th>
                  <th className="px-4 py-2.5">Total</th>
                  <th className="px-4 py-2.5">Grade</th>
                  <th className="px-4 py-2.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {visible.map((r) => (
                  <tr key={r.id}>
                    <td className="px-4 py-2.5">{r.semester}</td>
                    <td className="px-4 py-2.5">
                      <span className="font-bold text-ycce-navy">{r.subject_code}</span> {r.subject_name}
                    </td>
                    <td className="px-4 py-2.5">{r.internal_marks} + {r.external_marks}</td>
                    <td className="px-4 py-2.5 font-semibold">{r.total_marks}/{r.max_marks}</td>
                    <td className="px-4 py-2.5 font-bold text-ycce-royal">{r.grade}</td>
                    <td className="px-4 py-2.5">
                      <StatusBadge status={r.is_backlog ? 'backlog' : r.is_published ? 'verified' : 'draft'} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </GlassCard>
      </div>

      <Modal open={entryOpen} onClose={() => setEntryOpen(false)} title="Enter / Publish Subject Marks">
        <form onSubmit={handleEntry} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <input required value={form.subject_code} onChange={(e) => setForm({ ...form, subject_code: e.target.value })} placeholder="Subject code" className="input-field" />
            <input required type="number" min={1} max={8} value={form.semester} onChange={(e) => setForm({ ...form, semester: Number(e.target.value) })} placeholder="Semester" className="input-field" />
          </div>
          <input required value={form.subject_name} onChange={(e) => setForm({ ...form, subject_name: e.target.value })} placeholder="Subject name" className="input-field" />
          <div className="grid grid-cols-3 gap-3">
            <input required type="number" min={0} max={50} value={form.internal_marks} onChange={(e) => setForm({ ...form, internal_marks: Number(e.target.value) })} placeholder="Internal" className="input-field" />
            <input required type="number" min={0} max={100} value={form.external_marks} onChange={(e) => setForm({ ...form, external_marks: Number(e.target.value) })} placeholder="External" className="input-field" />
            <input required type="number" min={1} max={6} value={form.credits} onChange={(e) => setForm({ ...form, credits: Number(e.target.value) })} placeholder="Credits" className="input-field" />
          </div>
          <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
            <input type="checkbox" checked={form.is_published} onChange={(e) => setForm({ ...form, is_published: e.target.checked })} />
            Publish immediately & notify student
          </label>
          <button type="submit" className="btn-primary w-full">Save Result</button>
        </form>
      </Modal>
    </div>
  );
}
