import { useState, type FormEvent } from 'react';
import { ClipboardList, Plus, Upload, CheckCircle2 } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useCampusData } from '@/context/CampusDataContext';
import { GlassCard, Modal, PageHeader, StatusBadge } from '@/components/ui/Primitives';
import { formatDateTime } from '@/lib/utils';

export function AssignmentsPage() {
  const { user } = useAuth();
  const { assignments, submissions, createAssignment, submitAssignment, gradeSubmission } = useCampusData();
  const [createOpen, setCreateOpen] = useState(false);
  const [submitTarget, setSubmitTarget] = useState<string | null>(null);
  const [subText, setSubText] = useState('');
  const [subFile, setSubFile] = useState('');
  const [gradeTarget, setGradeTarget] = useState<string | null>(null);
  const [gradeMarks, setGradeMarks] = useState(18);
  const [gradeFeedback, setGradeFeedback] = useState('');

  const [form, setForm] = useState({
    subject_code: 'CT301',
    subject_name: 'Design & Analysis of Algorithms',
    title: '',
    description: '',
    max_marks: 20,
    due_at: '2026-12-28T17:00',
  });

  if (!user) return null;
  const isStaff = ['faculty', 'hod', 'department_admin', 'super_admin'].includes(user.role);

  const handleCreate = (e: FormEvent) => {
    e.preventDefault();
    createAssignment({
      ...form,
      branch_code: 'CT',
      year_of_study: 3,
      division: 'A',
      faculty_name: user.full_name,
      due_at: new Date(form.due_at).toISOString(),
    });
    setCreateOpen(false);
    setForm({ ...form, title: '', description: '' });
  };

  const handleStudentSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!submitTarget) return;
    submitAssignment(submitTarget, subText, subFile || 'submission.pdf');
    setSubmitTarget(null);
    setSubText('');
    setSubFile('');
  };

  const handleGrade = (e: FormEvent) => {
    e.preventDefault();
    if (!gradeTarget) return;
    gradeSubmission(gradeTarget, gradeMarks, gradeFeedback);
    setGradeTarget(null);
    setGradeFeedback('');
  };

  return (
    <div>
      <PageHeader
        eyebrow="Homework & Coursework"
        title="Assignments & Submissions"
        description="Faculty publish deadlines and evaluate submissions. Students upload work, track status, and read feedback."
        actions={
          isStaff && (
            <button type="button" onClick={() => setCreateOpen(true)} className="btn-primary text-xs">
              <Plus className="h-3.5 w-3.5" /> Create Assignment
            </button>
          )
        }
      />

      <div className="space-y-5">
        {assignments.map((asg) => {
          const asgSubs = submissions.filter((s) => s.assignment_id === asg.id);
          const mySub = asgSubs.find((s) => s.student_id === user.id);
          return (
            <GlassCard key={asg.id} className="space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 text-xs">
                    <span className="font-bold text-ycce-royal">{asg.subject_code}</span>
                    <span className="text-slate-400">•</span>
                    <span className="text-slate-500">
                      {asg.branch_code} Yr {asg.year_of_study} Div {asg.division}
                    </span>
                    <span className="text-slate-400">•</span>
                    <span className="font-semibold text-amber-700">Due {formatDateTime(asg.due_at)}</span>
                  </div>
                  <h3 className="mt-1 font-display text-lg font-bold text-ycce-navy">{asg.title}</h3>
                  <p className="mt-1 text-xs text-slate-600">{asg.description}</p>
                </div>
                <div className="flex flex-col items-end gap-2">
                  <span className="badge border border-slate-200 bg-slate-50 text-slate-700">
                    Max {asg.max_marks} marks
                  </span>
                  {mySub && <StatusBadge status={mySub.status} />}
                </div>
              </div>

              {user.role === 'student' && (
                <div className="border-t border-slate-100 pt-3">
                  {mySub ? (
                    <div className="rounded-xl bg-emerald-50/70 p-3 text-xs text-emerald-900">
                      <p className="font-semibold">
                        <CheckCircle2 className="mr-1 inline h-3.5 w-3.5" /> Submitted ({mySub.file_name})
                        {mySub.marks != null && ` — Score: ${mySub.marks}/${asg.max_marks}`}
                      </p>
                      {mySub.feedback && <p className="mt-1 text-emerald-800">Feedback: {mySub.feedback}</p>}
                    </div>
                  ) : (
                    <button type="button" onClick={() => setSubmitTarget(asg.id)} className="btn-primary py-2 text-xs">
                      <Upload className="h-3.5 w-3.5" /> Submit Assignment
                    </button>
                  )}
                </div>
              )}

              {isStaff && asgSubs.length > 0 && (
                <div className="border-t border-slate-100 pt-3">
                  <p className="mb-2 text-[11px] font-bold uppercase text-slate-400">
                    Submissions ({asgSubs.length})
                  </p>
                  <div className="space-y-2">
                    {asgSubs.map((s) => (
                      <div key={s.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs">
                        <div>
                          <p className="font-semibold text-ycce-navy">{s.student_name} ({s.enrollment_no})</p>
                          <p className="text-slate-500">{s.file_name} • {s.submission_text}</p>
                          {s.marks != null && (
                            <p className="mt-0.5 font-semibold text-emerald-700">
                              Graded: {s.marks}/{asg.max_marks} — {s.feedback}
                            </p>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setGradeTarget(s.id);
                            setGradeMarks(s.marks ?? asg.max_marks);
                            setGradeFeedback(s.feedback ?? '');
                          }}
                          className="btn-secondary py-1.5 text-xs"
                        >
                          <ClipboardList className="h-3.5 w-3.5" /> {s.marks != null ? 'Update Grade' : 'Grade'}
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </GlassCard>
          );
        })}
      </div>

      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Create Assignment">
        <form onSubmit={handleCreate} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <input required value={form.subject_code} onChange={(e) => setForm({ ...form, subject_code: e.target.value })} placeholder="Subject code" className="input-field" />
            <input required type="number" min={1} value={form.max_marks} onChange={(e) => setForm({ ...form, max_marks: Number(e.target.value) })} placeholder="Max marks" className="input-field" />
          </div>
          <input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Assignment title" className="input-field" />
          <textarea required rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Instructions..." className="input-field" />
          <input required type="datetime-local" value={form.due_at} onChange={(e) => setForm({ ...form, due_at: e.target.value })} className="input-field" />
          <button type="submit" className="btn-primary w-full">Publish Assignment</button>
        </form>
      </Modal>

      <Modal open={Boolean(submitTarget)} onClose={() => setSubmitTarget(null)} title="Submit Assignment">
        <form onSubmit={handleStudentSubmit} className="space-y-3">
          <textarea required rows={3} value={subText} onChange={(e) => setSubText(e.target.value)} placeholder="Notes or summary of your work..." className="input-field" />
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Attachment File (PDF/DOCX)</label>
            <input
              type="file"
              accept=".pdf,.doc,.docx,.txt,.zip"
              onChange={(e) => setSubFile(e.target.files?.[0]?.name ?? '')}
              className="input-field text-xs"
            />
          </div>
          <button type="submit" className="btn-primary w-full">Upload Submission</button>
        </form>
      </Modal>

      <Modal open={Boolean(gradeTarget)} onClose={() => setGradeTarget(null)} title="Evaluate Submission">
        <form onSubmit={handleGrade} className="space-y-3">
          <input required type="number" min={0} max={100} value={gradeMarks} onChange={(e) => setGradeMarks(Number(e.target.value))} placeholder="Marks" className="input-field" />
          <textarea required rows={3} value={gradeFeedback} onChange={(e) => setGradeFeedback(e.target.value)} placeholder="Constructive feedback..." className="input-field" />
          <button type="submit" className="btn-primary w-full">Save Evaluation</button>
        </form>
      </Modal>
    </div>
  );
}
