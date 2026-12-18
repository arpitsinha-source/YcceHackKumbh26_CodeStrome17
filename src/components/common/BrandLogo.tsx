import { cn } from '@/lib/utils';

export function BrandLogo({
  compact = false,
  className,
}: {
  compact?: boolean;
  className?: string;
}) {
  return (
    <div className={cn('inline-flex items-center gap-2.5', className)}>
      <div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-ycce-navy via-ycce-blue to-ycce-sky text-white shadow-md">
        <svg viewBox="0 0 28 28" className="h-6 w-6" fill="none" aria-hidden="true">
          <path
            d="M14 3L25 8.5L14 14L3 8.5L14 3Z"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinejoin="round"
            fill="rgba(255,255,255,0.2)"
          />
          <path d="M6.5 11.5V18.5C6.5 18.5 9.8 22 14 22C18.2 22 21.5 18.5 21.5 18.5V11.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          <path d="M23.5 10V17.5" stroke="#FCD34D" strokeWidth="2" strokeLinecap="round" />
        </svg>
      </div>
      {!compact && (
        <div className="leading-tight">
          <p className="font-display text-base font-extrabold tracking-tight text-ycce-navy">
            Campus<span className="text-ycce-royal">Flow</span>
          </p>
          <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-500">
            YCCE Nagpur
          </p>
        </div>
      )}
    </div>
  );
}
