import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { attachRooms } from './server/rooms.mjs'
import { exhibition } from './src/data/exhibition.js'

/** Ruangan multiplayer ikut hidup di `npm run dev`, satu port dengan Vite */
const rooms = {
  name: 'museum-rooms',
  configureServer(server) {
    if (server.httpServer) attachRooms(server.httpServer)
  },
}

/**
 * Judul & deskripsi pratinjau link diambil dari exhibition.js. Gambar pratinjau butuh alamat
 * lengkap: isi SITE_URL saat build (mis. SITE_URL=https://ruangkita.com npm run build), atau
 * pakai `npm start` — server produksi mengisinya otomatis dari alamat yang dibuka.
 */
const shareMeta = {
  name: 'share-meta',
  transformIndexHtml(html) {
    const names = exhibition.people.map((p) => p.name).join(' & ')
    const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')
    return html
      .replaceAll('%MUSEUM_TITLE%', esc(`${exhibition.title} · ${names}`))
      .replaceAll('%MUSEUM_DESC%', esc(`Museum 3D kenangan ${names}. Masuk berdua, jalan-jalan, main bareng, dan buka peti kejutannya.`))
      .replaceAll('%SITE_URL%', (process.env.SITE_URL ?? '').replace(/\/$/, ''))
  },
}

export default defineConfig({
  plugins: [react(), rooms, shareMeta],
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
