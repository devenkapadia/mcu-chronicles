/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      // Design tokens live in src/index.css (:root) as RGB channels so opacity modifiers (bg-gold/10) keep working.
      colors: {
        ink: 'rgb(var(--c-bg) / <alpha-value>)', // primary background
        navy: {
          DEFAULT: 'rgb(var(--c-bg2) / <alpha-value>)', // secondary background
          2: 'rgb(var(--c-card) / <alpha-value>)', // card background
          3: 'rgb(var(--c-elev) / <alpha-value>)', // elevated card background
        },
        gold: {
          DEFAULT: 'rgb(var(--c-gold) / <alpha-value>)', // cinematic gold (primary accent)
          soft: 'rgb(var(--c-gold-soft) / <alpha-value>)',
          dim: 'rgb(var(--c-gold-dim) / <alpha-value>)',
        },
        crimson: {
          DEFAULT: 'rgb(var(--c-danger) / <alpha-value>)', // danger / conflict
          soft: 'rgb(var(--c-danger-soft) / <alpha-value>)',
        },
        nova: {
          DEFAULT: 'rgb(var(--c-violet) / <alpha-value>)', // multiverse purple (secondary accent)
          soft: 'rgb(var(--c-violet-soft) / <alpha-value>)',
        },
        paper: 'rgb(var(--c-text) / <alpha-value>)', // primary text
        mute: 'rgb(var(--c-text2) / <alpha-value>)', // secondary text
        dim: 'rgb(var(--c-text3) / <alpha-value>)', // muted text (non-essential copy only)
        line: 'rgb(var(--c-line) / <alpha-value>)', // borders
      },
      boxShadow: {
        card: '0 1px 0 0 rgb(255 255 255 / 0.03) inset, 0 12px 28px -16px rgb(0 0 0 / 0.75)',
        float: '0 18px 50px -12px rgb(0 0 0 / 0.85)',
      },
      fontFamily: {
        sans: ['"Inter Variable"', 'Inter', 'system-ui', '"Segoe UI"', 'sans-serif'],
        display: ['"Cinzel Variable"', 'Cinzel', 'Georgia', 'serif'],
      },
      keyframes: {
        floaty: {
          '0%,100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-8px)' },
        },
        spinSlow: { to: { transform: 'rotate(360deg)' } },
        fadeUp: {
          from: { opacity: 0, transform: 'translateY(16px)' },
          to: { opacity: 1, transform: 'translateY(0)' },
        },
        pulseGlow: {
          '0%,100%': { opacity: 0.55 },
          '50%': { opacity: 1 },
        },
      },
      animation: {
        floaty: 'floaty 7s ease-in-out infinite',
        'spin-slow': 'spinSlow 90s linear infinite',
        'spin-slower': 'spinSlow 140s linear infinite reverse',
        'fade-up': 'fadeUp 0.9s ease-out both',
        'pulse-glow': 'pulseGlow 4s ease-in-out infinite',
      },
    },
  },
  plugins: [],
}
