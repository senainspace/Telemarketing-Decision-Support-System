/**
 * Shared design tokens (same look as the Career Tool: near-black page, borderless rounded cards, one lime accent).
 * Every page uses these values; avoid one-off sizes and colors in components.
 *
 * Colors are CSS variables (src/index.css) holding "R G B" triplets, so one class name works
 * in both themes and Tailwind opacity modifiers still apply (e.g. bg-ink/10).
 * The dark theme is switched with the `dark` class on <html> (see src/theme.tsx).
 *
 *   --bg         page                               → bg-app
 *   --surface    cards, menu items                  → bg-surface, bg-bg
 *   --surface-2  inner rows and wells inside cards  → bg-bg-2
 *   --hover      hover of controls                  → bg-hover
 *   --deep       panels that hold inputs            → bg-deep
 *   --field      inputs and selects                 → bg-field
 *   --border     faint outlines                     → border-line
 *   --text       main text                          → text-ink (+ ink-80/20/10/4 tints)
 *   --muted      secondary text                     → text-ink-40
 *   --lime       the accent as a FILL               → bg-lime + text-on-lime
 *   --accent     the accent as text, line, outline  → text-accent (lime on dark, near-black on light)
 *   --chart-1..5 chart series: lime, then neutral greys
 */

const v = (name) => `rgb(var(--${name}) / <alpha-value>)`;
const a = (name, alpha) => `rgb(var(--${name}) / ${alpha})`;

/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      fontSize: {
        // captions, labels, table headers, trends
        xs: ['13px', { lineHeight: '18px' }],
        // body text, table cells, buttons, menu items
        label: ['15px', { lineHeight: '22px' }],
        sm: ['15px', { lineHeight: '22px' }],
        // card titles (semibold)
        title: ['17px', { lineHeight: '24px', letterSpacing: '-0.02em' }],
        // KPI numbers and page titles (medium)
        kpi: ['32px', { lineHeight: '36px', letterSpacing: '-0.035em' }],
        '2xl': ['28px', { lineHeight: '34px', letterSpacing: '-0.035em' }],
      },
      fontWeight: {
        regular: '400',
        semibold: '600',
      },
      colors: {
        ink: {
          DEFAULT: v('text'),
          80: a('text', 0.8),
          40: v('muted'),
          20: a('text', 0.45),
          10: a('text', 0.1),
          4: a('text', 0.05),
        },
        'on-ink': v('on-ink'),
        app: v('bg'),
        deep: v('deep'),
        hover: v('hover'),
        lime: {
          DEFAULT: v('lime'),
          deep: v('lime-deep'), // hover
        },
        'on-lime': v('on-lime'),
        bg: {
          DEFAULT: v('surface'),
          2: v('surface-2'),
        },
        surface: {
          DEFAULT: v('surface'),
          3: a('text', 0.04), // row hover
        },
        line: v('border'),
        terminal: {
          DEFAULT: v('terminal'), // ETL log background (dark in both themes)
          text: v('terminal-text'),
          ok: v('terminal-ok'),
          danger: v('terminal-danger'),
        },
        accent: v('accent'),
        field: v('field'), // inputs and selects
        chart: {
          1: v('chart-1'),
          2: v('chart-2'),
          3: v('chart-3'),
          4: v('chart-4'),
          5: v('chart-5'),
        },
        status: {
          success: v('success'),
          'success-bg': a('success', 0.14),
          danger: v('danger'),
          'danger-bg': a('danger', 0.12),
          info: v('info'),
          'info-bg': a('info', 0.13),
          warning: v('warning'),
          'warning-bg': a('warning', 0.15),
          purple: v('purple'),
        },
      },
      borderRadius: {
        4: '4px',
        8: '8px',
        12: '12px',
        14: '14px', // inputs, notes, logo
        18: '18px', // inner rows and wells
        26: '26px', // cards, KPI cards
        80: '80px', // pills: buttons, chips, menu items
      },
      spacing: {
        // menu and right panel widths are resizable: limits and defaults in src/layout/RightPanelContext.tsx
        header: '72px', // top bar height
        row: '42px', // table row height
        page: '24px', // content padding
        gap: '14px', // between cards
        section: '14px', // between page sections
        card: '22px', // card and KPI inner padding
        kpi: '108px', // KPI card height
        'menu-item': '40px', // left menu item height
      },
      borderWidth: {
        hair: '1px',
      },
      boxShadow: {
        card: 'none',
        pop: '0 8px 28px rgb(0 0 0 / 0.16)',
        toast: '0 8px 24px rgb(0 0 0 / 0.18)',
      },
      keyframes: {
        'toast-in': { from: { opacity: '0', transform: 'translateY(8px)' }, to: { opacity: '1', transform: 'none' } },
        'pop-in': { from: { opacity: '0', transform: 'scale(0.98)' }, to: { opacity: '1', transform: 'none' } },
      },
      animation: {
        'toast-in': 'toast-in 160ms ease-out',
        'pop-in': 'pop-in 120ms ease-out',
      },
    },
  },
  plugins: [],
};
