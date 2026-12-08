import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// In development, /api calls are proxied to the Spring Boot backend on port 8080.
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    proxy: {
      '/api': 'http://localhost:8080',
      // live seat updates (STOMP over WebSocket)
      '/ws': { target: 'ws://localhost:8080', ws: true },
    },
  },
})
