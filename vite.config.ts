import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  // Relative asset paths, so the build works at any sub-path (e.g. GitHub Pages at /<repo>/).
  base: './',
  plugins: [react()],
})
