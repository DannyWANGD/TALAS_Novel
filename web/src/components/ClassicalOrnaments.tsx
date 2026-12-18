import React from 'react';

/** Subtle classical Chinese square cinnabar seal */
export const RedSeal: React.FC<{ text: string; size?: 'sm' | 'md' }> = ({
  text,
  size = 'sm',
}) => {
  const cls =
    size === 'md'
      ? 'h-7 w-7 text-xs tracking-normal'
      : 'h-6 w-6 text-[11px] tracking-normal';
  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center border border-[#f7f4ec]/40 bg-[var(--accent)] font-song font-semibold text-[#f7f4ec] shadow-sm ${cls}`}
      aria-hidden="true"
    >
      {text}
    </span>
  );
};

/** Delicate classical cloud-scroll horizontal section divider */
export const CloudDivider: React.FC<{ label?: string }> = ({ label }) => (
  <div className="flex items-center justify-center gap-4 py-2">
    <span className="h-px flex-1 bg-gradient-to-r from-transparent via-[var(--border-strong)] to-[var(--gold)]/60" />
    <svg
      viewBox="0 0 36 12"
      className="h-3 w-7 shrink-0 text-[var(--gold)]"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.1}
      aria-hidden="true"
    >
      <path d="M1 6 H11 C13 6 14 2.5 18 2.5 C22 2.5 23 6 25 6 H35" />
      <circle cx="18" cy="6.5" r="1.4" fill="currentColor" stroke="none" />
    </svg>
    {label && (
      <span className="shrink-0 font-kai text-xs tracking-[0.28em] text-[var(--ink-secondary)] sm:text-[13px]">
        {label}
      </span>
    )}
    <svg
      viewBox="0 0 36 12"
      className="h-3 w-7 shrink-0 text-[var(--gold)]"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.1}
      aria-hidden="true"
    >
      <path d="M1 6 H11 C13 6 14 2.5 18 2.5 C22 2.5 23 6 25 6 H35" />
      <circle cx="18" cy="6.5" r="1.4" fill="currentColor" stroke="none" />
    </svg>
    <span className="h-px flex-1 bg-gradient-to-l from-transparent via-[var(--border-strong)] to-[var(--gold)]/60" />
  </div>
);

/** Refined classical scroll corner mount around rendered paintings */
export const ScrollFrame: React.FC<{
  children: React.ReactNode;
  className?: string;
}> = ({ children, className = '' }) => (
  <div
    className={`relative border border-[var(--border-strong)] bg-[var(--bg-card)] p-2 shadow-[0_8px_30px_rgba(35,31,27,0.06)] sm:p-2.5 ${className}`}
  >
    {/* Four delicate classical Huiwen corner accents */}
    <span
      aria-hidden="true"
      className="pointer-events-none absolute left-1 top-1 h-3 w-3 border-l-[1.5px] border-t-[1.5px] border-[var(--gold)]/80"
    />
    <span
      aria-hidden="true"
      className="pointer-events-none absolute right-1 top-1 h-3 w-3 border-r-[1.5px] border-t-[1.5px] border-[var(--gold)]/80"
    />
    <span
      aria-hidden="true"
      className="pointer-events-none absolute bottom-1 left-1 h-3 w-3 border-b-[1.5px] border-l-[1.5px] border-[var(--gold)]/80"
    />
    <span
      aria-hidden="true"
      className="pointer-events-none absolute bottom-1 right-1 h-3 w-3 border-b-[1.5px] border-r-[1.5px] border-[var(--gold)]/80"
    />
    {children}
  </div>
);
