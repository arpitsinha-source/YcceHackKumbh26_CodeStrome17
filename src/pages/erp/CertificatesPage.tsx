import { useState, type FormEvent } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { CheckCircle2, FileBadge, Printer, Send, XCircle } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useCampusData } from '@/context/CampusDataContext';
import { openPrintableReport } from '@/lib/exports';
import { AlertBanner, GlassCard, Modal, PageHeader, StatusBadge } from '@/components/ui/Primitives';
import { formatDate } from '@/lib/utils';
import type { CertificateRequest } from '@/types/database';

export function CertificatesPage() {
  const { user } = useAuth();
  const { certificates, requestCertificate, decideCertificate } = useCampusData();
  const [certType, setCertType] = useState<CertificateRequest['certificate_type']>('bonafide');
  const [purpose, setPurpose] = useState('');
  const [previewCert, setPreviewCert] = useState<CertificateRequest | null>(null);

  if (!user) return null;
  const canApprove = ['hod', 'department_admin', 'super_admin'].includes(user.role);

  const handleRequest = (e: FormEvent) => {
    e.preventDefault();
    requestCertificate(certType, purpose);
    setPurpose('');
  };

  const printCertificate = (cert: CertificateRequest) => {
    openPrintableReport({
      title: `${cert.certificate_type.replace('_', ' ').toUpperCase()} CERTIFICATE`,
      subtitle: 'Yeshwantrao Chavan College of Engineering, Nagpur — Authorized Issuance',
      meta: [
        { label: 'Student Name', value: cert.student_name },
        { label: 'Enrollment No', value: cert.enrollment_no },
        { label: 'Verification ID', value: cert.verification_code ?? 'NOT ISSUED' },
        { label: 'Issued Date', value: cert.issued_at ? formatDate(cert.issued_at) : 'Pending' },
      ],
      headers: ['Field', 'Details'],
      rows: [
        ['Certificate Type', cert.certificate_type.toUpperCase()],
        ['Purpose', cert.purpose],
        ['Authorization Status', cert.status.toUpperCase()],
        ['QR Verification Payload', cert.verification_code ?? 'UNAUTHORIZED'],
      ],
      footerNote: 'Issued only after authorized HOD/Admin approval. Verify QR code against CampusFlow ledger.',
    });
  };

  return (
    <div>
      <PageHeader
        eyebrow="Document Issuance"
        title="Certificate Management"
        description="Request Bonafide, Leaving, Character, Conduct, or Fee Clearance certificates with QR verification."
      />

      <AlertBanner tone="info" title="Strict Authorization Gate" className="mb-6">
        Official certificates cannot be generated or exported as approved until an authorized HOD or Admin
        approves the request and issues a unique verification code via Edge Function{' '}
        <code>generate-certificate-token</code>.
      </AlertBanner>

      <div className="grid gap-6 lg:grid-cols-12">
        {user.role === 'student' && (
          <GlassCard className="lg:col-span-4">
            <h2 className="flex items-center gap-2 font-display text-lg font-bold text-ycce-navy">
              <FileBadge className="h-5 w-5 text-ycce-royal" /> New Request
            </h2>
            <form onSubmit={handleRequest} className="mt-4 space-y-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Certificate Type</label>
                <select value={certType} onChange={(e) => setCertType(e.target.value as typeof certType)} className="input-field">
                  <option value="bonafide">Bonafide Certificate</option>
                  <option value="leaving">Leaving / Transfer Certificate</option>
                  <option value="character">Character Certificate</option>
                  <option value="fee_clearance">Fee Clearance Certificate</option>
                  <option value="conduct">Conduct Certificate</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Purpose</label>
                <textarea required rows={3} value={purpose} onChange={(e) => setPurpose(e.target.value)} placeholder="e.g. Scholarship renewal, Passport, Internship..." className="input-field" />
              </div>
              <button type="submit" className="btn-primary w-full">
                <Send className="h-4 w-4" /> Submit Request
              </button>
            </form>
          </GlassCard>
        )}

        <div className={`space-y-4 ${user.role === 'student' ? 'lg:col-span-8' : 'lg:col-span-12'}`}>
          {certificates.map((c) => (
            <GlassCard key={c.id} className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold uppercase text-ycce-royal">
                    {c.certificate_type.replace('_', ' ')} Certificate
                  </span>
                  <StatusBadge status={c.status} />
                </div>
                <p className="mt-1 text-sm font-bold text-ycce-navy">{c.student_name} ({c.enrollment_no})</p>
                <p className="text-xs text-slate-600">Purpose: {c.purpose}</p>
                {c.verification_code && (
                  <p className="mt-1 text-[11px] font-semibold text-emerald-700">
                    Verification ID: {c.verification_code}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap gap-2">
                {c.status === 'issued' && (
                  <>
                    <button type="button" onClick={() => setPreviewCert(c)} className="btn-secondary py-1.5 text-xs">
                      View QR
                    </button>
                    <button type="button" onClick={() => printCertificate(c)} className="btn-primary py-1.5 text-xs">
                      <Printer className="h-3.5 w-3.5" /> Export PDF
                    </button>
                  </>
                )}
                {canApprove && c.status === 'pending' && (
                  <>
                    <button type="button" onClick={() => decideCertificate(c.id, 'issued')} className="btn-primary py-1.5 text-xs">
                      <CheckCircle2 className="h-3.5 w-3.5" /> Approve & Issue QR
                    </button>
                    <button type="button" onClick={() => decideCertificate(c.id, 'rejected', 'Incomplete records')} className="btn-danger py-1.5 text-xs">
                      <XCircle className="h-3.5 w-3.5" /> Reject
                    </button>
                  </>
                )}
              </div>
            </GlassCard>
          ))}
        </div>
      </div>

      <Modal open={Boolean(previewCert)} onClose={() => setPreviewCert(null)} title="QR Verification Token">
        {previewCert?.verification_code && (
          <div className="flex flex-col items-center text-center">
            <QRCodeSVG
              value={`https://campusflow.ycce.edu/verify/${previewCert.verification_code}`}
              size={180}
              fgColor="#0F2942"
            />
            <p className="mt-4 font-mono text-sm font-bold text-ycce-navy">{previewCert.verification_code}</p>
            <p className="mt-1 text-xs text-slate-500">
              {previewCert.certificate_type.toUpperCase()} • {previewCert.student_name}
            </p>
          </div>
        )}
      </Modal>
    </div>
  );
}
