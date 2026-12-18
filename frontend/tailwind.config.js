/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './sidepanel.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      // The one accent colour (D55): Apple's link/button blue #0071e3 at 600. Change it here, not in components.
      colors: {
        blue: {
          50: '#eef6ff',
          100: '#d9eaff',
          200: '#b5d6ff',
          300: '#84bbfa',
          400: '#4b9bf2',
          500: '#1a82ea',
          600: '#0071e3',
          700: '#0060c2',
          800: '#004f9e',
          900: '#003e7c',
          950: '#002a55',
        },
      },
      // Apple-style motion: one easing for every transition, a quick press and a slower release.
      transitionTimingFunction: { DEFAULT: 'cubic-bezier(0.25, 0.1, 0.25, 1)', out: 'cubic-bezier(0.22, 1, 0.36, 1)' },
      keyframes: {
        'fade-in-up': { from: { opacity: '0', transform: 'translateY(6px)' }, to: { opacity: '1', transform: 'none' } },
        stamp: {
          '0%': { opacity: '0', transform: 'scale(1.8) rotate(-14deg)' },
          '60%': { opacity: '1', transform: 'scale(0.94) rotate(-5deg)' },
          '100%': { opacity: '0.9', transform: 'scale(1) rotate(-6deg)' },
        },
      },
      animation: { 'fade-in-up': 'fade-in-up 350ms cubic-bezier(0.22, 1, 0.36, 1) both', stamp: 'stamp 420ms 150ms cubic-bezier(.3,.7,.4,1) both' },
    },
  },
  plugins: [],
}
