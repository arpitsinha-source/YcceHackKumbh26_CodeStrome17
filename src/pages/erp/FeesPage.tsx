import { CreditCard, Printer, ShieldAlert, Receipt } from 'lucide-react';
import { useCampusData } from '@/context/CampusDataContext';
import { isPaymentConfigured } from '@/config/env';
import { openPrintableReport } from '@/lib/exports';
import { AlertBanner, GlassCard, PageHeader, StatCard, StatusBadge } from '@/components/ui/Primitives';
import { formatCurrencyINR, formatDate } from '@/lib/utils';
import type { FeeItem } from '@/types/database';

export function FeesPage() {
  const { fees, requestFeeRefund, notify } = useCampusData();

  const totalPending = fees.reduce((s, f) => s + Math.max(0, f.total_amount - f.paid_amount), 0);
  const totalPaid = fees.reduce((s, f) => s + f.paid_amount, 0);

  const printReceipt = (fee: FeeItem) => {
    openPrintableReport({
      title: `Fee Receipt — ${fee.receipt_no ?? 'PENDING'}`,
      subtitle: 'Yeshwantrao Chavan College of Engineering, Nagpur • CampusFlow ERP',
      meta: [
        { label: 'Student', value: fee.student_name },
        { label: 'Enrollment', value: fee.enrollment_no },
        { label: 'Verification Code', value: fee.verification_code ?? 'UNVERIFIED' },
        { label: 'Status', value: fee.status.toUpperCase() },
      ],
      headers: ['Fee Component', 'Amount (INR)'],
      rows: [
        ...fee.breakdown.map((b) => [b.label, formatCurrencyINR(b.amount)]),
        ['Total Paid', formatCurrencyINR(fee.paid_amount)],
      ],
      footerNote: 'Receipt is valid only when backed by server-verified payment gateway signature.',
    });
  };

  const handlePayAttempt = () => {
    if (!isPaymentConfigured) {
      notify('Payment gateway is not configured yet. Set VITE_RAZORPAY_KEY_ID and server RAZORPAY_KEY_SECRET.');
    }
  };

  return (
    <div>
      <PageHeader
        eyebrow="Finance & Accounts"
        title="Fees, Payments & Receipts"
        description="Semester fee breakdown, server-verified online payment architecture, downloadable receipts, and refund tracking."
      />

      {!isPaymentConfigured && (
        <AlertBanner tone="warning" title="Payment Gateway Setup Required (Test Mode)" className="mb-6">
          <ShieldAlert className="mr-1 inline h-3.5 w-3.5" />
          To uphold strict payment integrity, CampusFlow <strong>never</strong> marks a fee paid from a
          frontend button click. Configure <code>VITE_RAZORPAY_KEY_ID</code> and the server secret{' '}
          <code>RAZORPAY_KEY_SECRET</code> on Edge Function <code>verify-payment</code> for HMAC-SHA256
          verified test-mode payments. No card numbers or CVVs are ever stored.
        </AlertBanner>
      )}

      <div className="mb-6 grid gap-4 sm:grid-cols-2">
        <StatCard label="Total Verified Paid" value={formatCurrencyINR(totalPaid)} hint="Backed by receipt verification codes" icon={<Receipt className="h-5 w-5" />} tone="emerald" />
        <StatCard label="Pending Balance" value={formatCurrencyINR(totalPending)} hint="Due per semester schedule" icon={<CreditCard className="h-5 w-5" />} tone={totalPending > 0 ? 'amber' : 'emerald'} />
      </div>

      <div className="space-y-5">
        {fees.map((fee) => {
          const balance = Math.max(0, fee.total_amount - fee.paid_amount);
          return (
            <GlassCard key={fee.id} className="space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <span className="text-xs font-bold text-ycce-royal">Semester {fee.semester}</span>
                  <h3 className="font-display text-lg font-bold text-ycce-navy">{fee.title}</h3>
                  <p className="text-xs text-slate-500">Due Date: {formatDate(fee.due_date)}</p>
                </div>
                <StatusBadge status={fee.status} />
              </div>

              <div className="grid gap-2 rounded-xl border border-slate-100 bg-slate-50/80 p-4 text-xs sm:grid-cols-2">
                {fee.breakdown.map((b) => (
                  <div key={b.label} className="flex justify-between">
                    <span className="text-slate-600">{b.label}</span>
                    <span className="font-semibold text-ycce-navy">{formatCurrencyINR(b.amount)}</span>
                  </div>
                ))}
                <div className="col-span-full mt-2 flex justify-between border-t border-slate-200 pt-2 text-sm font-bold text-ycce-navy">
                  <span>Total Payable / Balance</span>
                  <span>
                    {formatCurrencyINR(fee.total_amount)} (Balance: {formatCurrencyINR(balance)})
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {fee.status === 'verified' ? (
                  <>
                    <button type="button" onClick={() => printReceipt(fee)} className="btn-primary py-2 text-xs">
                      <Printer className="h-3.5 w-3.5" /> Download / Print Receipt ({fee.receipt_no})
                    </button>
                    {fee.refund_status === 'none' ? (
                      <button type="button" onClick={() => requestFeeRefund(fee.id)} className="btn-secondary py-2 text-xs">
                        Request Refund Review
                      </button>
                    ) : (
                      <StatusBadge status={`refund_${fee.refund_status}`} />
                    )}
                  </>
                ) : (
                  <button type="button" onClick={handlePayAttempt} className="btn-secondary py-2 text-xs">
                    <CreditCard className="h-3.5 w-3.5" />{' '}
                    {isPaymentConfigured ? 'Pay via Test Gateway' : 'Gateway Setup Required to Pay Online'}
                  </button>
                )}
              </div>
            </GlassCard>
          );
        })}
      </div>
    </div>
  );
}
