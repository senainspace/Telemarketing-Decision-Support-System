/**
 * Shared design tokens (SnowUI dashboard style). Every page uses these values;
 * avoid one-off sizes and colors in components.
 *
 * Colors are CSS variables (src/index.css) holding "R G B" triplets, so one class name works
 * in both themes and Tailwind opacity modifiers still apply (e.g. bg-ink/10).
 * The dark theme is switched with the `dark` class on <html> (see src/theme.tsx).
 *
 *   --bg         area around the app frame          → bg-app
 *   --frame      the app frame, menus, side panel   → bg-frame (also inputs on cards)
 *   --surface    cards                              → bg-surface, bg-bg
 *   --surface-2  wells and toolbars inside cards    → bg-bg-2
 *   --border     frame and column separators        → border-line
 *   --text       main text                          → text-ink (+ ink-80/20/10/4 tints)
 *   --muted      secondary text                     → text-ink-40
 *   --on-ink     text on an inverted fill           → text-on-ink (primary buttons)
 *   --field      inputs and selects                 → bg-field
 *   --accent-*   KPI card fills (light blue / lilac, dark tones in the dark theme)
 *   --chart-*    chart series (blue, purple, teal, green, gray)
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
        xs: ['12px', { lineHeight: '16px', letterSpacing: '0px' }],
        // body text, table cells, buttons, menu items
        label: ['13px', { lineHeight: '18px', letterSpacing: '0px' }],
        // section and card titles (semibold)
        sm: ['14px', { lineHeight: '20px', letterSpacing: '0px' }],
        // KPI numbers
        kpi: ['22px', { lineHeight: '28px', letterSpacing: '-0.2px' }],
        '2xl': ['22px', { lineHeight: '28px', letterSpacing: '-0.2px' }],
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
          20: a('text', 0.28),
          10: a('text', 0.1),
          4: a('text', 0.05),
        },
        'on-ink': v('on-ink'),
        app: v('bg'),
        frame: v('frame'),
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
        },
        accent: {
          blue: v('accent-blue'),
          indigo: v('accent-indigo'),
          DEFAULT: v('accent'),
        },
        field: v('field'), // inputs and selects
        chart: {
          blue: v('chart-blue'),
          purple: v('chart-purple'),
          teal: v('chart-teal'),
          green: v('chart-green'),
          gray: v('chart-gray'),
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
        16: '16px', // cards, KPI cards
        20: '20px', // app frame
        24: '24px',
        80: '80px',
      },
      spacing: {
        // menu and right panel widths are resizable: limits and defaults in src/layout/RightPanelContext.tsx
        header: '56px', // top bar height
        row: '40px', // table row height
        page: '24px', // content padding
        gap: '16px', // between cards
        section: '20px', // between page sections
        card: '20px', // card and KPI inner padding
        kpi: '96px', // KPI card height
        frame: '16px', // space around the app frame
        'menu-item': '32px', // left menu item height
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
