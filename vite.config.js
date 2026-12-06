import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { attachRooms } from './server/rooms.mjs'

/** Ruangan multiplayer ikut hidup di `npm run dev`, satu port dengan Vite */
const rooms = {
  name: 'museum-rooms',
  configureServer(server) {
    if (server.httpServer) attachRooms(server.httpServer)
  },
}

export default defineConfig({
  plugins: [react(), rooms],
  // host: true → bisa dibuka dari HP di Wi-Fi yang sama
  server: { port: 5173, open: true, host: true },
  build: {
    chunkSizeWarningLimit: 1600,
    rollupOptions: {
      output: {
        // Pisahkan library 3D agar cache browser lebih efektif
        manualChunks(id) {
          if (id.includes('node_modules/three') || id.includes('node_modules/@react-three/')) return 'vendor-3d'
          if (id.includes('node_modules/react')) return 'vendor-react'
        },
      },
    },
  },
})
