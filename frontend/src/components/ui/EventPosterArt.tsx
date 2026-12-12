interface EventPosterArtProps {
  eventCode: string;
  category: string;
  className?: string;
}

interface PosterTheme {
  bg: string;
  primary: string;
  secondary: string;
  highlight: string;
}

const CATEGORY_THEMES: Record<string, PosterTheme> = {
  concert: {
    bg: '#103D37',
    primary: '#F2A922',
    secondary: '#E84A27',
    highlight: '#FEF3C7',
  },
  theatre: {
    bg: '#7C2D12',
    primary: '#FDBA74',
    secondary: '#F2A922',
    highlight: '#FFF7ED',
  },
  conference: {
    bg: '#0C4A6E',
    primary: '#38BDF8',
    secondary: '#F2A922',
    highlight: '#E0F2FE',
  },
  sports: {
    bg: '#14532D',
    primary: '#A3E635',
    secondary: '#F2A922',
    highlight: '#ECFCCB',
  },
};

function hashCode(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function EventPosterArt({
  eventCode,
  category,
  className = '',
}: EventPosterArtProps) {
  const normalizedCategory = category.trim().toLowerCase();
  const theme: PosterTheme = CATEGORY_THEMES[normalizedCategory] ?? {
    bg: '#102A26',
    primary: '#F2A922',
    secondary: '#E84A27',
    highlight: '#F6F5F0',
  };

  const seed = hashCode(`${eventCode}:${normalizedCategory}`);
  const cx = 60 + (seed % 180);
  const cy = 28 + ((seed >> 4) % 54);
  const radius = 36 + ((seed >> 8) % 24);
  const angle = (seed % 30) - 15;

  return (
    <svg
      viewBox="0 0 320 128"
      aria-hidden="true"
      className={`w-full h-full object-cover ${className}`}
      preserveAspectRatio="xMidYMid slice"
    >
      <rect width="320" height="128" fill={theme.bg} />

      {/* Subtle architectural diagonal lines */}
      <g opacity="0.14" stroke={theme.highlight} strokeWidth="1">
        <line x1="0" y1="32" x2="320" y2="32" />
        <line x1="0" y1="64" x2="320" y2="64" />
        <line x1="0" y1="96" x2="320" y2="96" />
        <line x1="80" y1="0" x2="80" y2="128" />
        <line x1="160" y1="0" x2="160" y2="128" />
        <line x1="240" y1="0" x2="240" y2="128" />
      </g>

      {normalizedCategory === 'concert' && (
        <g transform={`rotate(${angle} ${cx} ${cy})`}>
          <circle cx={cx} cy={cy} r={radius + 26} fill="none" stroke={theme.primary} strokeWidth="1.5" opacity="0.35" />
          <circle cx={cx} cy={cy} r={radius + 12} fill="none" stroke={theme.primary} strokeWidth="2.5" opacity="0.6" />
          <circle cx={cx} cy={cy} r={radius} fill={theme.primary} opacity="0.92" />
          <circle cx={cx + 38} cy={cy + 24} r={22} fill={theme.secondary} opacity="0.9" />
          <circle cx={cx} cy={cy} r={8} fill={theme.bg} />
        </g>
      )}

      {normalizedCategory === 'theatre' && (
        <g>
          <path d={`M0,128 Q${cx},16 320,128 Z`} fill={theme.secondary} opacity="0.28" />
          <path d={`M30,128 Q160,${cy - 10} 290,128 Z`} fill={theme.primary} opacity="0.85" />
          <circle cx={cx} cy={36} r={18} fill={theme.highlight} opacity="0.9" />
        </g>
      )}

      {normalizedCategory === 'conference' && (
        <g>
          <rect x={cx - 42} y={18} width="84" height="84" rx="16" fill={theme.primary} opacity="0.22" transform={`rotate(${angle} ${cx} 60)`} />
          <circle cx={cx + 32} cy={cy + 8} r={radius} fill={theme.primary} opacity="0.85" />
          <rect x={cx - 56} y={42} width="52" height="52" rx="26" fill={theme.secondary} opacity="0.92" />
        </g>
      )}

      {normalizedCategory === 'sports' && (
        <g>
          <path d={`M-20,118 C80,${cy} 220,${cy + 30} 340,12`} fill="none" stroke={theme.primary} strokeWidth="14" opacity="0.85" />
          <path d={`M-20,136 C85,${cy + 20} 225,${cy + 50} 340,34`} fill="none" stroke={theme.secondary} strokeWidth="8" opacity="0.85" />
          <circle cx={255} cy={38} r={22} fill={theme.highlight} opacity="0.92" />
        </g>
      )}

      {!CATEGORY_THEMES[normalizedCategory] && (
        <g>
          <circle cx={cx} cy={cy} r={radius} fill={theme.primary} opacity="0.85" />
          <rect x={cx + 24} y={24} width="64" height="64" rx="18" fill={theme.secondary} opacity="0.85" />
        </g>
      )}
    </svg>
  );
}
