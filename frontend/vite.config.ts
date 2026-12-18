import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Web app (login, check, history, review queue, pricing). `npm run dev` → http://localhost:5173
export default defineConfig({
  plugins: [react()],
  // The fake API reads data/sample-pack/ (one folder up from the frontend).
  server: { port: 5173, fs: { allow: ['..'] } },
})
