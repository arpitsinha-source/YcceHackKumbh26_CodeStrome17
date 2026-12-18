import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { AlertTriangle, CheckCircle2, Info, Inbox, X } from 'lucide-react';

export function GlassCard({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return <div className={cn('glass-card p-5 sm:p-6', className)}>{children}</div>;
}

export function StatCard({
  label,
  value,
  hint,
  icon,
  tone = 'blue',
}: {
  label: string;
  value: string | number;
  hint?: string;
  icon: ReactNode;
  tone?: 'blue' | 'emerald' | 'amber' | 'rose' | 'slate';
}) {
  const toneClasses: Record<string, string> = {
    blue: 'from-blue-50 to-sky-50 text-ycce-royal border-blue-100',
    emerald: 'from-emerald-50 to-teal-50 text-emerald-700 border-emerald-100',
    amber: 'from-amber-50 to-orange-50 text-amber-700 border-amber-100',
    rose: 'from-rose-50 to-pink-50 text-rose-700 border-rose-100',
    slate: 'from-slate-50 to-slate-100 text-slate-700 border-slate-200',
  };
  return (
    <div className="glass-panel flex items-start justify-between gap-3 p-5 transition hover:shadow-glass">
      <div className="min-w-0">
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</p>
        <p className="mt-1.5 font-display text-2xl font-bold text-ycce-navy">{value}</p>
        {hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
      </div>
      <div
        className={cn(
          'flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border bg-gradient-to-br',
          toneClasses[tone]
        )}
      >
        {icon}
      </div>
    </div>
  );
}

export function StatusBadge({
  status,
  className,
}: {
  status: string;
  className?: string;
}) {
  const key = status.toLowerCase();
  const styles =
    ['present', 'approved', 'issued', 'verified', 'safe', 'graded', 'committed', 'open', 'completed'].includes(key)
      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
      : ['late', 'warning', 'pending', 'under_review', 'changes_requested', 'upcoming', 'initiated', 'refund_requested', 'submitted', 'pending_verification'].includes(key)
      ? 'bg-amber-50 text-amber-800 border border-amber-200'
      : ['absent', 'rejected', 'shortage', 'cancelled', 'failed', 'emergency'].includes(key)
      ? 'bg-rose-50 text-rose-700 border border-rose-200'
      : 'bg-slate-100 text-slate-700 border border-slate-200';
  return <span className={cn('badge capitalize', styles, className)}>{status.replace(/_/g, ' ')}</span>;
}

export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        {eyebrow && (
          <p className="text-xs font-bold uppercase tracking-widest text-ycce-royal">{eyebrow}</p>
        )}
        <h1 className="mt-1 font-display text-2xl font-bold tracking-tight text-ycce-navy sm:text-3xl">
          {title}
        </h1>
        {description && <p className="mt-1 max-w-2xl text-sm text-slate-600">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function AlertBanner({
  tone = 'info',
  title,
  children,
  className,
}: {
  tone?: 'info' | 'warning' | 'success' | 'danger';
  title?: string;
  children: ReactNode;
  className?: string;
}) {
  const styles = {
    info: 'bg-blue-50/90 border-blue-200 text-blue-900',
    warning: 'bg-amber-50/90 border-amber-200 text-amber-900',
    success: 'bg-emerald-50/90 border-emerald-200 text-emerald-900',
    danger: 'bg-rose-50/90 border-rose-200 text-rose-900',
  }[tone];
  const Icon =
    tone === 'warning' || tone === 'danger' ? AlertTriangle : tone === 'success' ? CheckCircle2 : Info;
  return (
    <div className={cn('flex items-start gap-3 rounded-xl border px-4 py-3 text-sm', styles, className)}>
      <Icon className="mt-0.5 h-4 w-4 shrink-0" />
      <div className="min-w-0 flex-1">
        {title && <p className="font-semibold">{title}</p>}
        <div className={title ? 'mt-0.5 text-xs leading-relaxed opacity-90' : 'text-xs leading-relaxed'}>
          {children}
        </div>
      </div>
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white/60 px-6 py-12 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-500">
        <Inbox className="h-6 w-6" />
      </div>
      <h3 className="mt-3 font-display text-base font-semibold text-ycce-navy">{title}</h3>
      <p className="mt-1 max-w-md text-sm text-slate-500">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function Modal({
  open,
  onClose,
  title,
  children,
  maxWidth = 'max-w-xl',
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  maxWidth?: string;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-sm">
      <div className={cn('glass-panel max-h-[90vh] w-full overflow-y-auto p-6', maxWidth)}>
        <div className="mb-4 flex items-center justify-between gap-3 border-b border-slate-100 pb-3">
          <h2 className="font-display text-lg font-bold text-ycce-navy">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
