/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './sidepanel.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      keyframes: {
        'fade-in-up': { from: { opacity: '0', transform: 'translateY(6px)' }, to: { opacity: '1', transform: 'none' } },
        pop: { '0%': { transform: 'scale(0.5)', opacity: '0' }, '70%': { transform: 'scale(1.12)', opacity: '1' }, '100%': { transform: 'scale(1)' } },
      },
      animation: { 'fade-in-up': 'fade-in-up 300ms ease-out both', pop: 'pop 450ms 120ms cubic-bezier(.2,.8,.3,1.2) both' },
    },
  },
  plugins: [],
}
