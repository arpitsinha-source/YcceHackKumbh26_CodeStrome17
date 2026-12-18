import { ShieldCheck, Building2, Users, Activity } from 'lucide-react';
import { YCCE_BRANCHES, ROLE_LABELS } from '@/config/ycce';
import { useCampusData } from '@/context/CampusDataContext';
import { GlassCard, PageHeader, StatCard, StatusBadge } from '@/components/ui/Primitives';
import { formatDateTime } from '@/lib/utils';

export function AdminManagementPage() {
  const { auditLogs, facultyPool, attendanceThreshold, setAttendanceThreshold } = useCampusData();

  return (
    <div>
      <PageHeader
        eyebrow="Governance & Security"
        title="Admin Console & Audit Logs"
        description="Manage institutional branch configuration, attendance thresholds, role policies, and immutable audit trails."
      />

      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Verified Branches" value={YCCE_BRANCHES.length} hint="Preserved YCCE programs" icon={<Building2 className="h-5 w-5" />} tone="blue" />
        <StatCard label="Faculty Pool" value={facultyPool.length} hint="Illustrative entries" icon={<Users className="h-5 w-5" />} tone="emerald" />
        <StatCard label="Min Attendance Rule" value={`${attendanceThreshold}%`} hint="Configurable policy" icon={<ShieldCheck className="h-5 w-5" />} tone="amber" />
        <StatCard label="Audit Log Events" value={auditLogs.length} hint="Recorded actions" icon={<Activity className="h-5 w-5" />} tone="slate" />
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <GlassCard className="lg:col-span-5 space-y-4">
          <h2 className="font-display text-lg font-bold text-ycce-navy">System Policy Settings</h2>
          <div>
            <label className="mb-1 flex justify-between text-xs font-semibold text-slate-700">
              <span>Minimum Attendance Threshold</span>
              <span className="text-ycce-royal">{attendanceThreshold}%</span>
            </label>
            <input
              type="range"
              min={60}
              max={90}
              value={attendanceThreshold}
              onChange={(e) => setAttendanceThreshold(Number(e.target.value))}
              className="w-full accent-ycce-royal"
            />
          </div>
          <div>
            <h3 className="mb-2 text-xs font-bold uppercase text-slate-500">RBAC Role Hierarchy</h3>
            <div className="space-y-1.5 text-xs">
              {Object.entries(ROLE_LABELS).map(([k, label]) => (
                <div key={k} className="flex items-center justify-between rounded-lg border border-slate-100 bg-slate-50 px-3 py-2">
                  <span className="font-semibold text-ycce-navy">{label}</span>
                  <span className="font-mono text-[10px] text-slate-500">{k}</span>
                </div>
              ))}
            </div>
          </div>
        </GlassCard>

        <GlassCard className="overflow-hidden p-0 lg:col-span-7">
          <div className="border-b border-slate-100 p-5">
            <h2 className="font-display text-lg font-bold text-ycce-navy">Audit Log Trail</h2>
            <p className="text-xs text-slate-500">Every approval, schedule commit, certificate issuance, and evidence review is logged.</p>
          </div>
          <div className="max-h-[420px] overflow-y-auto">
            <table className="w-full text-left text-xs">
              <thead className="sticky top-0 bg-slate-50 text-[11px] uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-2.5">Time</th>
                  <th className="px-4 py-2.5">Actor</th>
                  <th className="px-4 py-2.5">Action</th>
                  <th className="px-4 py-2.5">Summary</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {auditLogs.map((log) => (
                  <tr key={log.id}>
                    <td className="px-4 py-2.5 whitespace-nowrap text-slate-500">{formatDateTime(log.created_at)}</td>
                    <td className="px-4 py-2.5 font-semibold text-ycce-navy">{log.actor_name}</td>
                    <td className="px-4 py-2.5">
                      <StatusBadge status={log.action} className="text-[10px]" />
                    </td>
                    <td className="px-4 py-2.5 text-slate-600">{log.summary}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </GlassCard>
      </div>
    </div>
  );
}
