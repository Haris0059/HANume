import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { resolve } from 'node:path'

// Chrome extension (Manifest V3). `npm run build:ext` → load dist-extension/ in chrome://extensions.
export default defineConfig({
  plugins: [react()],
  publicDir: 'extension-public', // manifest.json is copied as-is
  build: {
    outDir: 'dist-extension',
    emptyOutDir: true,
    rollupOptions: {
      input: {
        sidepanel: resolve(__dirname, 'sidepanel.html'),
        background: resolve(__dirname, 'src/extension/background.ts'),
      },
      output: {
        // The manifest points at a fixed file name for the service worker.
        entryFileNames: (chunk) => (chunk.name === 'background' ? 'background.js' : 'assets/[name]-[hash].js'),
      },
    },
  },
})
