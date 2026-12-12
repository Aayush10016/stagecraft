interface StatusStampProps {
  label: string;
  tone?: 'crimson' | 'terracotta' | 'forest' | 'pine';
  rotated?: boolean;
  className?: string;
}

const TONE_CLASSES: Record<NonNullable<StatusStampProps['tone']>, string> = {
  crimson: 'border-crimson/40 text-crimson bg-rose-50',
  terracotta: 'border-terracotta/40 text-terracotta bg-orange-50',
  forest: 'border-forest/35 text-forest bg-emerald-50',
  pine: 'border-pine/25 text-pine bg-sand',
};

export function StatusStamp({
  label,
  tone = 'crimson',
  rotated = false,
  className = '',
}: StatusStampProps) {
  return (
    <span
      className={`inline-flex items-center rounded-full border px-3 py-1 font-mono text-[11px] font-bold uppercase tracking-wider ${
        TONE_CLASSES[tone]
      } ${rotated ? '-rotate-6 rounded-lg border-2 shadow-sm' : ''} ${className}`}
    >
      {label}
    </span>
  );
}
