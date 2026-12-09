import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// base './' keeps every asset URL relative so the build works from any
// sub-path (GitHub Pages project sites, Netlify, Vercel, or a plain file server).
export default defineConfig({
  base: './',
  plugins: [react()],
  build: {
    target: 'es2020',
    chunkSizeWarningLimit: 600,
  },
})
