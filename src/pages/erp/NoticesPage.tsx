import { useState, type FormEvent } from 'react';
import { Bell, Plus, Megaphone } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useCampusData } from '@/context/CampusDataContext';
import { GlassCard, Modal, PageHeader, StatusBadge } from '@/components/ui/Primitives';
import { formatDateTime } from '@/lib/utils';
import type { AppRole, NoticeCategory } from '@/types/database';

const ALL_ROLES: AppRole[] = ['student', 'parent', 'faculty', 'hod', 'department_admin', 'super_admin'];

export function NoticesPage() {
  const { user } = useAuth();
  const { notices, publishNotice } = useCampusData();
  const [open, setOpen] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState<string>('all');

  const [form, setForm] = useState({
    title: '',
    body: '',
    category: 'college_announcement' as NoticeCategory,
    is_public: true,
    is_pinned: false,
    target_department: 'CT',
  });

  if (!user) return null;
  const canPublish = ['faculty', 'hod', 'department_admin', 'super_admin'].includes(user.role);
  const visible = notices.filter((n) => categoryFilter === 'all' || n.category === categoryFilter);

  const handlePublish = (e: FormEvent) => {
    e.preventDefault();
    publishNotice({
      ...form,
      target_roles: ALL_ROLES,
      author_name: user.full_name,
    });
    setOpen(false);
    setForm({ ...form, title: '', body: '' });
  };

  return (
    <div>
      <PageHeader
        eyebrow="Instant Communication"
        title="Notices & Announcements"
        description="Targeted notifications by department, year, division, and role with real-time Supabase delivery when configured."
        actions={
          canPublish && (
            <button type="button" onClick={() => setOpen(true)} className="btn-primary text-xs">
              <Plus className="h-3.5 w-3.5" /> Publish Notice
            </button>
          )
        }
      />

      <div className="mb-5 flex flex-wrap gap-2">
        {['all', 'college_announcement', 'emergency', 'attendance_warning', 'timetable_change', 'event', 'placement'].map(
          (cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={categoryFilter === cat ? 'btn-primary py-1.5 text-xs capitalize' : 'btn-secondary py-1.5 text-xs capitalize'}
            >
              {cat.replace(/_/g, ' ')}
            </button>
          )
        )}
      </div>

      <div className="space-y-4">
        {visible.map((n) => (
          <GlassCard key={n.id} className={n.category === 'emergency' ? 'border-rose-300 bg-rose-50/40' : ''}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                {n.category === 'emergency' ? (
                  <Megaphone className="h-4 w-4 text-rose-600" />
                ) : (
                  <Bell className="h-4 w-4 text-ycce-royal" />
                )}
                <StatusBadge status={n.category} />
                {n.is_public && <span className="badge bg-slate-100 text-slate-600">Public</span>}
              </div>
              <span className="text-xs text-slate-500">{formatDateTime(n.created_at)}</span>
            </div>
            <h3 className="mt-2 font-display text-lg font-bold text-ycce-navy">{n.title}</h3>
            <p className="mt-1 text-sm text-slate-600">{n.body}</p>
            <p className="mt-2 text-[11px] font-medium text-slate-400">
              Published by {n.author_name} {n.target_department ? `• Dept: ${n.target_department}` : '• Institute-wide'}
            </p>
          </GlassCard>
        ))}
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title="Publish New Notice">
        <form onSubmit={handlePublish} className="space-y-3">
          <input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Notice headline" className="input-field" />
          <div className="grid grid-cols-2 gap-3">
            <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as NoticeCategory })} className="input-field">
              <option value="college_announcement">College Announcement</option>
              <option value="emergency">Emergency Notice</option>
              <option value="timetable_change">Timetable Change</option>
              <option value="attendance_warning">Attendance Warning</option>
              <option value="fee_reminder">Fee Reminder</option>
              <option value="examination">Examination Notice</option>
              <option value="result_published">Result Published</option>
              <option value="placement">Placement Update</option>
              <option value="event">Event</option>
            </select>
            <input value={form.target_department} onChange={(e) => setForm({ ...form, target_department: e.target.value })} placeholder="Dept code (e.g. CT)" className="input-field" />
          </div>
          <textarea required rows={4} value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} placeholder="Full circular details..." className="input-field" />
          <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
            <input type="checkbox" checked={form.is_public} onChange={(e) => setForm({ ...form, is_public: e.target.checked })} />
            Show on public website News & Notices page
          </label>
          <button type="submit" className="btn-primary w-full">Publish & Broadcast</button>
        </form>
      </Modal>
    </div>
  );
}
