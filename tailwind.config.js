// Design tokens from the Stitch design system (../03_TECHNICAL/STITCH/lore_design_system.md).
// Colours resolve to the CSS variables in src/styles.css, so one class works in both themes.
// Spacing uses Tailwind's default 4 px scale, which matches the design system
// (xs 4 = 1, sm 8 = 2, md 16 = 4, lg 24 = 6, xl 32 = 8, 2xl 48 = 12, 3xl 64 = 16).
const color = (name) => `rgb(var(--color-${name}) / <alpha-value>)`;

/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{html,ts}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        background: color('background'),
        surface: color('surface'),
        'surface-secondary': color('surface-secondary'),
        primary: color('primary'),
        'on-primary': color('on-primary'),
        'on-surface': color('on-surface'),
        muted: color('muted'),
        border: color('border'),
      },
      borderRadius: {
        sm: '8px',
        DEFAULT: '12px',
        md: '16px',
        lg: '20px',
        xl: '24px',
        full: '9999px',
      },
      fontFamily: {
        display: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        sans: ['"Instrument Sans"', 'system-ui', 'sans-serif'],
      },
      fontSize: {
        'display-lg': ['40px', { lineHeight: '46px', letterSpacing: '-0.02em', fontWeight: '600' }],
        'display-lg-mobile': [
          '30px',
          { lineHeight: '36px', letterSpacing: '-0.02em', fontWeight: '600' },
        ],
        'headline-lg': [
          '28px',
          { lineHeight: '34px', letterSpacing: '-0.015em', fontWeight: '600' },
        ],
        'headline-md': [
          '20px',
          { lineHeight: '26px', letterSpacing: '-0.01em', fontWeight: '600' },
        ],
        'body-lg': ['17px', { lineHeight: '26px', letterSpacing: '0em', fontWeight: '400' }],
        'body-md': ['15px', { lineHeight: '22px', letterSpacing: '0em', fontWeight: '400' }],
        'label-lg': ['15px', { lineHeight: '20px', letterSpacing: '0em', fontWeight: '500' }],
        'label-md': ['13px', { lineHeight: '18px', letterSpacing: '0.01em', fontWeight: '500' }],
        'label-sm': ['12px', { lineHeight: '16px', letterSpacing: '0.02em', fontWeight: '500' }],
      },
      transitionDuration: {
        'state-change': '140ms',
        'surface-enter': '280ms',
        'surface-exit': '180ms',
      },
      transitionTimingFunction: {
        'state-change': 'cubic-bezier(0.25, 0.1, 0.25, 1)',
        'surface-enter': 'cubic-bezier(0.22, 1, 0.36, 1)',
        'surface-exit': 'cubic-bezier(0.4, 0, 1, 1)',
      },
      animation: {
        'surface-enter': 'surface-enter 280ms cubic-bezier(0.22, 1, 0.36, 1) both',
      },
    },
  },
  plugins: [
    require('@tailwindcss/forms'),
    // Phones held sideways: the landing puts text and faces side by side.
    ({ addVariant }) =>
      addVariant(
        'flat',
        '@media (orientation: landscape) and (max-height: 500px) and (min-width: 560px)',
      ),
    // Where the footer shows (not on low desktop windows nor on phones held sideways), and the low
    // phones where it takes less room.
    ({ addVariant }) =>
      addVariant('foot', [
        '@media (min-height: 701px), (max-width: 1023px) and (min-height: 501px)',
      ]),
    ({ addVariant }) =>
      addVariant(
        'low',
        '@media (max-width: 1023px) and (min-height: 501px) and (max-height: 700px)',
      ),
  ],
};
