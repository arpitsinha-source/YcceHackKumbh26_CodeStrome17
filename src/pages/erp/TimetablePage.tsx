import { useState, useMemo, type FormEvent } from 'react';
import { CalendarClock, Plus, Printer, AlertTriangle } from 'lucide-react';
import { DAYS_OF_WEEK, TIMETABLE_SLOTS, YCCE_BRANCHES } from '@/config/ycce';
import { useAuth } from '@/context/AuthContext';
import { useCampusData } from '@/context/CampusDataContext';
import { detectTimetableConflicts } from '@/lib/timetable';
import { openPrintableReport } from '@/lib/exports';
import { AlertBanner, GlassCard, Modal, PageHeader, StatusBadge } from '@/components/ui/Primitives';

export function TimetablePage() {
  const { user } = useAuth();
  const { timetable, facultyPool, addTimetableEntry } = useCampusData();
  const [branch, setBranch] = useState('CT');
  const [year, setYear] = useState(3);
  const [division, setDivision] = useState('A');
  const [addOpen, setAddOpen] = useState(false);

  const [form, setForm] = useState({
    day_of_week: 3,
    start_time: '14:00',
    end_time: '15:00',
    subject_code: 'CT306',
    subject_name: 'Software Engineering',
    lecture_type: 'theory' as 'theory' | 'lab' | 'tutorial' | 'project',
    faculty_id: facultyPool[0]?.id ?? 'demo-faculty-1',
    room_code: 'CT-201',
    building_name: 'CT & IT Academic Block',
  });

  const canEdit = user && ['hod', 'department_admin', 'super_admin'].includes(user.role);
  const filtered = useMemo(
    () =>
      timetable.filter(
        (t) => t.branch_code === branch && t.year_of_study === year && t.division === division
      ),
    [timetable, branch, year, division]
  );

  const conflicts = useMemo(() => detectTimetableConflicts(timetable), [timetable]);

  const handleAdd = (e: FormEvent) => {
    e.preventDefault();
    const fac = facultyPool.find((f) => f.id === form.faculty_id);
    addTimetableEntry({
      branch_code: branch,
      year_of_study: year,
      division,
      batch_code: 'ALL',
      day_of_week: form.day_of_week,
      start_time: form.start_time,
      end_time: form.end_time,
      subject_code: form.subject_code,
      subject_name: form.subject_name,
      lecture_type: form.lecture_type,
      faculty_id: form.faculty_id,
      faculty_name: fac?.name ?? 'Faculty',
      room_code: form.room_code,
      building_name: form.building_name,
      status: 'active',
    });
    setAddOpen(false);
  };

  const printSchedule = () => {
    openPrintableReport({
      title: `Weekly Timetable — ${branch} Year ${year} Div ${division}`,
      subtitle: 'Operating Hours: 09:00 AM – 05:00 PM | Lunch Break: 01:00 PM – 02:00 PM',
      headers: ['Day', 'Time', 'Subject', 'Type', 'Faculty / Substitute', 'Room', 'Status'],
      rows: filtered.map((t) => [
        DAYS_OF_WEEK.find((d) => d.id === t.day_of_week)?.label ?? t.day_of_week,
        `${t.start_time}–${t.end_time}`,
        `${t.subject_code} ${t.subject_name}`,
        t.lecture_type,
        t.substitute_faculty_name ? `${t.substitute_faculty_name} (Sub)` : t.faculty_name,
        t.room_code,
        t.status,
      ]),
    });
  };

  return (
    <div>
      <PageHeader
        eyebrow="Live Timetable Engine"
        title="Weekly Timetable"
        description="09:00 AM to 05:00 PM operating hours with default 01:00 PM – 02:00 PM lunch break and real-time conflict checking."
        actions={
          <>
            <button type="button" onClick={printSchedule} className="btn-secondary text-xs">
              <Printer className="h-3.5 w-3.5" /> Print / PDF
            </button>
            {canEdit && (
              <button type="button" onClick={() => setAddOpen(true)} className="btn-primary text-xs">
                <Plus className="h-3.5 w-3.5" /> Add Lecture Slot
              </button>
            )}
          </>
        }
      />

      {/* Filters */}
      <GlassCard className="mb-5 flex flex-wrap items-end gap-3 p-4">
        <div>
          <label className="mb-1 block text-[11px] font-bold uppercase text-slate-500">Branch</label>
          <select value={branch} onChange={(e) => setBranch(e.target.value)} className="input-field py-2 text-xs">
            {YCCE_BRANCHES.map((b) => (
              <option key={b.code} value={b.code}>{b.code} — {b.name}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="mb-1 block text-[11px] font-bold uppercase text-slate-500">Year</label>
          <select value={year} onChange={(e) => setYear(Number(e.target.value))} className="input-field py-2 text-xs">
            {[1, 2, 3, 4].map((y) => (
              <option key={y} value={y}>Year {y}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="mb-1 block text-[11px] font-bold uppercase text-slate-500">Division</label>
          <select value={division} onChange={(e) => setDivision(e.target.value)} className="input-field py-2 text-xs">
            {['A', 'B', 'C'].map((d) => (
              <option key={d} value={d}>Div {d}</option>
            ))}
          </select>
        </div>
        <div className="ml-auto flex items-center gap-2 text-xs text-slate-500">
          <CalendarClock className="h-4 w-4 text-ycce-royal" />
          <span>{filtered.length} slot(s) loaded</span>
        </div>
      </GlassCard>

      {conflicts.length > 0 && (
        <AlertBanner tone="danger" title={`${conflicts.length} Timetable Conflict(s) Detected`} className="mb-5">
          <ul className="list-disc pl-4 space-y-0.5">
            {conflicts.map((c, i) => (
              <li key={i}>
                <AlertTriangle className="mr-1 inline h-3 w-3" /> {c.message}
              </li>
            ))}
          </ul>
        </AlertBanner>
      )}

      {/* Weekly Grid */}
      <GlassCard className="overflow-hidden p-0">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] border-collapse text-left text-xs">
            <thead className="bg-ycce-navy text-white">
              <tr>
                <th className="w-36 px-3 py-3 font-semibold">Time Slot</th>
                {DAYS_OF_WEEK.map((d) => (
                  <th key={d.id} className="px-3 py-3 font-semibold">{d.label}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {TIMETABLE_SLOTS.map((slot) => (
                <tr key={slot.start} className={slot.isLunch ? 'bg-amber-50/70' : 'bg-white'}>
                  <td className="px-3 py-3 font-semibold text-ycce-navy whitespace-nowrap">
                    {slot.label}
                  </td>
                  {slot.isLunch ? (
                    <td colSpan={6} className="px-3 py-3 text-center text-xs font-bold uppercase tracking-wider text-amber-800">
                      Default Lunch Break (01:00 PM – 02:00 PM)
                    </td>
                  ) : (
                    DAYS_OF_WEEK.map((d) => {
                      const matches = filtered.filter(
                        (e) =>
                          e.day_of_week === d.id &&
                          e.start_time <= slot.start &&
                          e.end_time > slot.start
                      );
                      return (
                        <td key={d.id} className="border-l border-slate-100 p-2 align-top">
                          {matches.map((m) => (
                            <div
                              key={m.id}
                              className={`rounded-xl border p-2 ${
                                m.status === 'substituted'
                                  ? 'border-amber-300 bg-amber-50'
                                  : m.lecture_type === 'lab'
                                  ? 'border-sky-200 bg-sky-50'
                                  : 'border-blue-100 bg-blue-50/60'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-1">
                                <span className="font-bold text-ycce-navy">{m.subject_code}</span>
                                <span className="text-[10px] font-semibold text-slate-500">{m.room_code}</span>
                              </div>
                              <p className="mt-0.5 line-clamp-1 font-medium text-slate-700">{m.subject_name}</p>
                              <p className="mt-0.5 truncate text-[10px] text-slate-500">
                                {m.substitute_faculty_name
                                  ? `Sub: ${m.substitute_faculty_name}`
                                  : m.faculty_name}
                              </p>
                              {m.status !== 'active' && (
                                <StatusBadge status={m.status} className="mt-1 text-[9px] px-1.5 py-0" />
                              )}
                            </div>
                          ))}
                        </td>
                      );
                    })
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </GlassCard>

      <Modal open={addOpen} onClose={() => setAddOpen(false)} title="Add Timetable Lecture Slot">
        <form onSubmit={handleAdd} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold">Day</label>
              <select value={form.day_of_week} onChange={(e) => setForm({ ...form, day_of_week: Number(e.target.value) })} className="input-field">
                {DAYS_OF_WEEK.map((d) => <option key={d.id} value={d.id}>{d.label}</option>)}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Type</label>
              <select value={form.lecture_type} onChange={(e) => setForm({ ...form, lecture_type: e.target.value as typeof form.lecture_type })} className="input-field">
                <option value="theory">Theory</option>
                <option value="lab">Lab</option>
                <option value="tutorial">Tutorial</option>
                <option value="project">Project</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold">Start Time (09:00–16:00)</label>
              <input type="time" min="09:00" max="16:00" value={form.start_time} onChange={(e) => setForm({ ...form, start_time: e.target.value })} className="input-field" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">End Time (10:00–17:00)</label>
              <input type="time" min="10:00" max="17:00" value={form.end_time} onChange={(e) => setForm({ ...form, end_time: e.target.value })} className="input-field" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <input required value={form.subject_code} onChange={(e) => setForm({ ...form, subject_code: e.target.value })} placeholder="Subject code" className="input-field" />
            <input required value={form.room_code} onChange={(e) => setForm({ ...form, room_code: e.target.value })} placeholder="Room code" className="input-field" />
          </div>
          <input required value={form.subject_name} onChange={(e) => setForm({ ...form, subject_name: e.target.value })} placeholder="Subject name" className="input-field" />
          <select value={form.faculty_id} onChange={(e) => setForm({ ...form, faculty_id: e.target.value })} className="input-field">
            {facultyPool.map((f) => <option key={f.id} value={f.id}>{f.name} ({f.department_code})</option>)}
          </select>
          <button type="submit" className="btn-primary w-full">Save Lecture Slot</button>
        </form>
      </Modal>
    </div>
  );
}
