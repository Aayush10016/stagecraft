import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        linen: '#F6F5F0',
        surface: '#FFFFFF',
        sand: '#ECEAE1',
        pine: '#102A26',
        muted: '#5A6B67',
        terracotta: {
          DEFAULT: '#E84A27',
          hover: '#CB3B1B',
        },
        marigold: '#F2A922',
        forest: '#15803D',
        crimson: '#BE123C',
      },
      fontFamily: {
        display: ['"Bricolage Grotesque"', 'sans-serif'],
        sans: ['"Plus Jakarta Sans"', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
      boxShadow: {
        card: '0 4px 20px -4px rgba(16, 42, 38, 0.08), 0 1px 3px rgba(16, 42, 38, 0.05)',
        'card-hover': '0 18px 36px -10px rgba(16, 42, 38, 0.16), 0 4px 12px rgba(16, 42, 38, 0.06)',
      },
    },
  },
  plugins: [],
};

export default config;
