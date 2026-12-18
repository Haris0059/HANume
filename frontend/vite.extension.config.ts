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
        bridge: resolve(__dirname, 'src/extension/bridge.ts'),
      },
      output: {
        // The manifest points at fixed file names for the service worker and the content script.
        entryFileNames: (chunk) => (['background', 'bridge'].includes(chunk.name) ? `${chunk.name}.js` : 'assets/[name]-[hash].js'),
      },
    },
  },
})
