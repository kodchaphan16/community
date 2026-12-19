import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  base: './',
  server: {
    allowedHosts: ['community.code-chill.com'],
    // proxy: {
    //   '/api': {
    //     target: 'http://localhost:3001',
    //     changeOrigin: true,
    //   },
    //   '/uploads': {
    //     target: 'http://localhost:3001',
    //     changeOrigin: true,
    //   }
    // }
  }
})
