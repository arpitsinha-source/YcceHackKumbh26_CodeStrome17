import { useState, type FormEvent } from 'react';
import { Sparkles, CheckCircle2, XCircle, RotateCcw, CalendarOff, Send } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useCampusData } from '@/context/CampusDataContext';
import { DAYS_OF_WEEK } from '@/config/ycce';
import { daysBetweenInclusive, formatDate } from '@/lib/utils';
import { AlertBanner, GlassCard, PageHeader, StatusBadge } from '@/components/ui/Primitives';

export function LeaveAndAIPage() {
  const { user } = useAuth();
  const {
    leaves,
    proposals,
    submitLeaveRequest,
    decideLeaveRequest,
    updateProposalStatus,
    commitProposal,
    revertProposal,
  } = useCampusData();

  const [leaveType, setLeaveType] = useState<'casual' | 'medical' | 'earned' | 'academic' | 'duty'>('casual');
  const [startDate, setStartDate] = useState('2026-12-23');
  const [endDate, setEndDate] = useState('2026-12-25');
  const [reason, setReason] = useState('');

  if (!user) return null;
  const isHodOrAdmin = ['hod', 'department_admin', 'super_admin'].includes(user.role);
  const totalDays = daysBetweenInclusive(startDate, endDate);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (totalDays <= 0) return;
    submitLeaveRequest({
      faculty_id: user.id,
      faculty_name: user.full_name,
      department_code: user.department_code ?? 'CT',
      leave_type: leaveType,
      start_date: startDate,
      end_date: endDate,
      total_days: totalDays,
      reason,
    });
    setReason('');
  };

  return (
    <div>
      <PageHeader
        eyebrow="Faculty Leave & AI Scheduling"
        title="Leave Workflow & AI Timetable Proposals"
        description="Short leave (≤7 days) ranks substitute faculty. Long leave (>7 days) builds a full AI-assisted timetable proposal. Every schedule commit requires explicit HOD approval and is reversible."
      />

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Leave Submission Form */}
        <GlassCard className="lg:col-span-5">
          <h2 className="flex items-center gap-2 font-display text-lg font-bold text-ycce-navy">
            <CalendarOff className="h-5 w-5 text-ycce-royal" /> Submit Faculty Leave
          </h2>
          <form onSubmit={handleSubmit} className="mt-4 space-y-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Leave Type</label>
              <select value={leaveType} onChange={(e) => setLeaveType(e.target.value as typeof leaveType)} className="input-field">
                <option value="casual">Casual Leave</option>
                <option value="medical">Medical Leave</option>
                <option value="academic">Academic / FDP</option>
                <option value="earned">Earned Leave</option>
                <option value="duty">On Duty</option>
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Start Date</label>
                <input type="date" required value={startDate} onChange={(e) => setStartDate(e.target.value)} className="input-field" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">End Date</label>
                <input type="date" required value={endDate} onChange={(e) => setEndDate(e.target.value)} className="input-field" />
              </div>
            </div>
            <AlertBanner tone={totalDays > 7 ? 'warning' : 'info'}>
              Duration: <strong>{totalDays} day(s)</strong> —{' '}
              {totalDays > 7
                ? 'Exceeds 7 days: automatically generates a full AI-assisted timetable proposal for HOD approval.'
                : 'Short leave (≤7 days): ranks best-fit substitute faculty awaiting HOD approval.'}
            </AlertBanner>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Reason</label>
              <textarea required rows={3} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="State leave purpose..." className="input-field" />
            </div>
            <button type="submit" disabled={totalDays <= 0} className="btn-primary w-full">
              <Send className="h-4 w-4" /> Submit Leave & Generate Plan
            </button>
          </form>
        </GlassCard>

        {/* Active Leave Requests */}
        <div className="space-y-4 lg:col-span-7">
          <h2 className="font-display text-lg font-bold text-ycce-navy">Leave Requests ({leaves.length})</h2>
          {leaves.map((lv) => (
            <GlassCard key={lv.id} className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="text-sm font-bold text-ycce-navy">{lv.faculty_name}</span>
                  <span className="ml-2 text-xs text-slate-500">
                    {lv.total_days} day(s) • {lv.leave_type}
                  </span>
                </div>
                <StatusBadge status={lv.status} />
              </div>
              <p className="text-xs text-slate-500">
                {formatDate(lv.start_date)} → {formatDate(lv.end_date)} •{' '}
                {lv.total_days > 7 ? 'Long Leave (>7d AI Proposal)' : 'Short Leave (≤7d Substitutes)'}
              </p>
              <p className="text-xs text-slate-700">{lv.reason}</p>
              {isHodOrAdmin && lv.status === 'pending' && (
                <div className="flex gap-2 pt-1">
                  <button type="button" onClick={() => decideLeaveRequest(lv.id, 'approved', 'Approved by HOD')} className="btn-primary py-1.5 text-xs">
                    <CheckCircle2 className="h-3.5 w-3.5" /> Approve Leave
                  </button>
                  <button type="button" onClick={() => decideLeaveRequest(lv.id, 'rejected', 'Conflicts with exam schedule')} className="btn-danger py-1.5 text-xs">
                    <XCircle className="h-3.5 w-3.5" /> Reject
                  </button>
                </div>
              )}
            </GlassCard>
          ))}
        </div>
      </div>

      {/* AI Proposals Section */}
      <div className="mt-8">
        <h2 className="mb-4 flex items-center gap-2 font-display text-xl font-bold text-ycce-navy">
          <Sparkles className="h-5 w-5 text-amber-500" /> AI Scheduling Proposals ({proposals.length})
        </h2>
        <div className="space-y-5">
          {proposals.map((p) => (
            <GlassCard key={p.id} className="space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <span className="text-[11px] font-bold uppercase text-ycce-royal">
                    {p.generated_by_model} • Dept {p.department_code}
                  </span>
                  <h3 className="font-display text-lg font-bold text-ycce-navy">{p.title}</h3>
                  <p className="mt-1 text-xs text-slate-600">{p.summary}</p>
                </div>
                <StatusBadge status={p.status} />
              </div>

              {p.conflicts.length > 0 && (
                <AlertBanner tone="warning" title="Detected Scheduling Notes / Conflicts">
                  {p.conflicts.join(' • ')}
                </AlertBanner>
              )}

              <div className="overflow-x-auto rounded-xl border border-slate-200">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-[11px] uppercase text-slate-500">
                    <tr>
                      <th className="px-3 py-2">Day / Time</th>
                      <th className="px-3 py-2">Subject</th>
                      <th className="px-3 py-2">Room</th>
                      <th className="px-3 py-2">Current</th>
                      <th className="px-3 py-2">Ranked Substitute</th>
                      <th className="px-3 py-2 text-right">Score</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {p.proposed_changes.map((c, idx) => (
                      <tr key={idx}>
                        <td className="px-3 py-2 font-medium text-ycce-navy">
                          {DAYS_OF_WEEK.find((d) => d.id === c.day_of_week)?.short} {c.time}
                        </td>
                        <td className="px-3 py-2 font-bold">{c.subject_code}</td>
                        <td className="px-3 py-2">{c.room_code}</td>
                        <td className="px-3 py-2 text-slate-500">{c.current_faculty}</td>
                        <td className="px-3 py-2 font-semibold text-emerald-700">{c.recommended_faculty}</td>
                        <td className="px-3 py-2 text-right font-bold">{c.match_score}/100</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {isHodOrAdmin && (
                <div className="flex flex-wrap gap-2">
                  {p.status !== 'committed' && (
                    <>
                      <button type="button" onClick={() => commitProposal(p.id)} className="btn-primary py-2 text-xs">
                        <CheckCircle2 className="h-3.5 w-3.5" /> Explicit HOD Approve & Commit to Live Timetable
                      </button>
                      <button
                        type="button"
                        onClick={() => updateProposalStatus(p.id, 'changes_requested', 'Rebalance workload before commit')}
                        className="btn-secondary py-2 text-xs"
                      >
                        Request Modifications
                      </button>
                    </>
                  )}
                  {p.status === 'committed' && (
                    <button type="button" onClick={() => revertProposal(p.id)} className="btn-secondary py-2 text-xs">
                      <RotateCcw className="h-3.5 w-3.5" /> Revert Timetable Changes
                    </button>
                  )}
                </div>
              )}
            </GlassCard>
          ))}
        </div>
      </div>
    </div>
  );
}
