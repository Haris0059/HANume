/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './sidepanel.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      keyframes: {
        'fade-in-up': { from: { opacity: '0', transform: 'translateY(6px)' }, to: { opacity: '1', transform: 'none' } },
        shimmer: { from: { transform: 'translateX(-100%)' }, to: { transform: 'translateX(100%)' } },
        stamp: {
          '0%': { opacity: '0', transform: 'scale(1.8) rotate(-14deg)' },
          '60%': { opacity: '1', transform: 'scale(0.94) rotate(-5deg)' },
          '100%': { opacity: '0.9', transform: 'scale(1) rotate(-6deg)' },
        },
        pop: { '0%': { transform: 'scale(0.5)', opacity: '0' }, '70%': { transform: 'scale(1.12)', opacity: '1' }, '100%': { transform: 'scale(1)' } },
      },
      animation: { 'fade-in-up': 'fade-in-up 300ms ease-out both', pop: 'pop 450ms 120ms cubic-bezier(.2,.8,.3,1.2) both', shimmer: 'shimmer 1.4s ease-in-out infinite', stamp: 'stamp 420ms 150ms cubic-bezier(.3,.7,.4,1) both' },
    },
  },
  plugins: [],
}
