import { Camera, CheckCircle2, Lock, XCircle } from 'lucide-react';
import { useCampusData } from '@/context/CampusDataContext';
import { AlertBanner, EmptyState, GlassCard, PageHeader, StatusBadge } from '@/components/ui/Primitives';
import { formatDateTime } from '@/lib/utils';

export function EvidenceReviewPage() {
  const { evidence, reviewEvidence } = useCampusData();

  return (
    <div>
      <PageHeader
        eyebrow="Authorized Reviewer Console"
        title="Selfie Attendance Evidence"
        description="Private Storage evidence review with timestamp, retention policy (90 days), and auditable verify/reject decisions."
      />

      <AlertBanner tone="info" title="Private Bucket Enforcement" className="mb-6">
        <Lock className="mr-1 inline h-3.5 w-3.5" />
        Selfie evidence is stored in the private <code>attendance-evidence</code> Supabase Storage bucket with
        no public URLs. Only the submitting student and authorized staff can read signed objects.
      </AlertBanner>

      {evidence.length === 0 ? (
        <EmptyState
          title="No Evidence Captures Yet"
          description="Evidence submitted from the Face + GPS attendance workflow will appear here for review."
        />
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {evidence.map((ev) => (
            <GlassCard key={ev.id} className="space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-xs font-bold text-ycce-royal">{ev.subject_code}</span>
                  <h3 className="font-display text-base font-bold text-ycce-navy">{ev.student_name}</h3>
                  <p className="text-[11px] text-slate-500">{ev.enrollment_no}</p>
                </div>
                <StatusBadge status={ev.verification_status} />
              </div>

              {ev.preview_data_url ? (
                <img
                  src={ev.preview_data_url}
                  alt="Selfie evidence"
                  className="h-44 w-full rounded-xl object-cover border border-slate-200"
                />
              ) : (
                <div className="flex h-36 items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50 text-xs text-slate-500">
                  <Camera className="mr-2 h-4 w-4" /> Protected path: {ev.storage_path}
                </div>
              )}

              <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-500">
                <div>Captured: {formatDateTime(ev.captured_at)}</div>
                <div>Retention until: {formatDateTime(ev.retention_until)}</div>
              </div>

              {ev.reviewer_notes && (
                <p className="rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600">{ev.reviewer_notes}</p>
              )}

              {ev.verification_status === 'pending' && (
                <div className="flex gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => reviewEvidence(ev.id, 'verified', 'Identity & timestamp manually verified by staff.')}
                    className="btn-primary flex-1 py-2 text-xs"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" /> Verify
                  </button>
                  <button
                    type="button"
                    onClick={() => reviewEvidence(ev.id, 'rejected', 'Rejected during authorized review.')}
                    className="btn-danger flex-1 py-2 text-xs"
                  >
                    <XCircle className="h-3.5 w-3.5" /> Reject
                  </button>
                </div>
              )}
            </GlassCard>
          ))}
        </div>
      )}
    </div>
  );
}
