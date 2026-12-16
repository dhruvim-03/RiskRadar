/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        // Core semantic tokens (CSS variable backed for light/dark + scoped previews)
        background: 'var(--background)',
        surface: 'var(--surface)',
        'surface-elevated': 'var(--surface-elevated)',
        'surface-muted': 'var(--surface-muted)',
        primary: {
          DEFAULT: 'var(--primary)',
          hover: 'var(--primary-hover)',
          foreground: 'var(--primary-foreground)',
          subtle: 'var(--primary-subtle)',
        },
        accent: {
          DEFAULT: 'var(--accent)',
          hover: 'var(--accent-hover)',
          foreground: 'var(--accent-foreground)',
          subtle: 'var(--accent-subtle)',
        },
        text: 'var(--text)',
        'text-secondary': 'var(--text-secondary)',
        muted: 'var(--muted)',
        border: {
          DEFAULT: 'var(--border)',
          strong: 'var(--border-strong)',
        },
        ring: 'var(--ring)',

        // Deep Navy / Slate base palette
        navy: {
          50: '#F3F6FB',
          100: '#E6ECF7',
          200: '#C8D5EB',
          300: '#9FB3D8',
          400: '#6D88BA',
          500: '#49659D',
          600: '#354D80',
          700: '#273A63',
          800: '#182542',
          900: '#101A30',
          950: '#09101F',
        },

        // Semantic Risk Tier Colors (LOW green, MEDIUM amber, HIGH orange, CRITICAL red)
        'risk-low': {
          DEFAULT: 'var(--risk-low)',
          bg: 'var(--risk-low-bg)',
          border: 'var(--risk-low-border)',
        },
        'risk-medium': {
          DEFAULT: 'var(--risk-medium)',
          bg: 'var(--risk-medium-bg)',
          border: 'var(--risk-medium-border)',
        },
        'risk-high': {
          DEFAULT: 'var(--risk-high)',
          bg: 'var(--risk-high-bg)',
          border: 'var(--risk-high-border)',
        },
        'risk-critical': {
          DEFAULT: 'var(--risk-critical)',
          bg: 'var(--risk-critical-bg)',
          border: 'var(--risk-critical-border)',
        },

        // General UI Status Colors
        success: 'var(--risk-low)',
        warning: 'var(--risk-medium)',
        danger: 'var(--risk-critical)',
        info: 'var(--primary)',
      },
      fontFamily: {
        sans: [
          'Inter',
          'system-ui',
          '-apple-system',
          'BlinkMacSystemFont',
          'Segoe UI',
          'Roboto',
          'sans-serif',
        ],
        mono: [
          'JetBrains Mono',
          'ui-monospace',
          'SFMono-Regular',
          'Menlo',
          'Monaco',
          'Consolas',
          'monospace',
        ],
      },
      fontSize: {
        '2xs': ['0.6875rem', { lineHeight: '1rem', letterSpacing: '0.02em' }],
        xs: ['0.75rem', { lineHeight: '1.125rem', letterSpacing: '0.01em' }],
        sm: ['0.875rem', { lineHeight: '1.25rem' }],
        base: ['0.9375rem', { lineHeight: '1.5rem' }],
        lg: ['1.125rem', { lineHeight: '1.75rem', letterSpacing: '-0.01em' }],
        xl: ['1.25rem', { lineHeight: '1.75rem', letterSpacing: '-0.015em' }],
        '2xl': ['1.5rem', { lineHeight: '2rem', letterSpacing: '-0.02em' }],
        '3xl': ['1.875rem', { lineHeight: '2.25rem', letterSpacing: '-0.025em' }],
        '4xl': ['2.25rem', { lineHeight: '2.5rem', letterSpacing: '-0.03em' }],
      },
      spacing: {
        '4.5': '1.125rem',
        '13': '3.25rem',
        '15': '3.75rem',
        '18': '4.5rem',
      },
      borderRadius: {
        xs: '4px',
        sm: '6px',
        md: '8px',
        DEFAULT: '10px',
        lg: '12px',
        xl: '16px',
        '2xl': '20px',
      },
      boxShadow: {
        xs: '0 1px 2px 0 rgba(16, 26, 48, 0.04)',
        sm: '0 1px 3px 0 rgba(16, 26, 48, 0.06), 0 1px 2px -1px rgba(16, 26, 48, 0.04)',
        md: '0 4px 12px -2px rgba(16, 26, 48, 0.08), 0 2px 6px -2px rgba(16, 26, 48, 0.04)',
        lg: '0 12px 28px -4px rgba(16, 26, 48, 0.12), 0 4px 10px -4px rgba(16, 26, 48, 0.05)',
        xl: '0 20px 44px -8px rgba(16, 26, 48, 0.18), 0 8px 16px -6px rgba(16, 26, 48, 0.08)',
        card: '0 1px 3px rgba(16, 26, 48, 0.04), 0 1px 2px rgba(16, 26, 48, 0.03)',
        'card-hover': '0 10px 24px -4px rgba(16, 26, 48, 0.09), 0 4px 8px -2px rgba(16, 26, 48, 0.04)',
        popover: '0 14px 32px -4px rgba(9, 16, 31, 0.18), 0 4px 12px -2px rgba(9, 16, 31, 0.08)',
        focus: '0 0 0 3px var(--ring)',
      },
      keyframes: {
        'fade-in': {
          from: { opacity: '0' },
          to: { opacity: '1' },
        },
        'slide-up': {
          from: { opacity: '0', transform: 'translateY(8px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
        'slide-down': {
          from: { opacity: '0', transform: 'translateY(-8px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
        'slide-in-right': {
          from: { opacity: '0', transform: 'translateX(100%)' },
          to: { opacity: '1', transform: 'translateX(0)' },
        },
        'slide-in-left': {
          from: { opacity: '0', transform: 'translateX(-100%)' },
          to: { opacity: '1', transform: 'translateX(0)' },
        },
        'scale-in': {
          from: { opacity: '0', transform: 'scale(0.96)' },
          to: { opacity: '1', transform: 'scale(1)' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
      },
      animation: {
        'fade-in': 'fade-in 180ms cubic-bezier(0.16, 1, 0.3, 1) both',
        'slide-up': 'slide-up 220ms cubic-bezier(0.16, 1, 0.3, 1) both',
        'slide-down': 'slide-down 200ms cubic-bezier(0.16, 1, 0.3, 1) both',
        'slide-in-right': 'slide-in-right 240ms cubic-bezier(0.16, 1, 0.3, 1) both',
        'slide-in-left': 'slide-in-left 240ms cubic-bezier(0.16, 1, 0.3, 1) both',
        'scale-in': 'scale-in 180ms cubic-bezier(0.16, 1, 0.3, 1) both',
        shimmer: 'shimmer 1.8s ease-in-out infinite',
      },
    },
  },
  plugins: [],
};
