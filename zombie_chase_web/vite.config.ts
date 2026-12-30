import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

const API_TARGET = 'http://localhost:8003'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/health': API_TARGET,
      '/api': API_TARGET,
      '/game': API_TARGET,
      '/static': API_TARGET,
      '/ws': {
        target: API_TARGET,
        ws: true,
      },
    },
  },
})