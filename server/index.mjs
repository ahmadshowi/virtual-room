import http from 'node:http'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import sirv from 'sirv'
import { attachRooms } from './rooms.mjs'

/** Server produksi: menyajikan hasil build (dist/) dan ruangan multiplayer di satu port */
const dist = fileURLToPath(new URL('../dist', import.meta.url))
const serve = sirv(dist, { etag: true })
const port = Number(process.env.PORT) || 4173

// Pratinjau link butuh alamat gambar lengkap → isi dari alamat yang sedang dibuka
let indexHtml = null
try {
  indexHtml = readFileSync(`${dist}/index.html`, 'utf8')
} catch {
  /* belum di-build */
}
function sendIndex(req, res) {
  const proto = String(req.headers['x-forwarded-proto'] ?? '').startsWith('https') ? 'https' : 'http'
  const host = String(req.headers['x-forwarded-host'] ?? req.headers.host ?? '').replace(/[^a-zA-Z0-9.:-]/g, '')
  const html = indexHtml.replace(/content="\/og\.jpg"/g, `content="${proto}://${host}/og.jpg"`)
  res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-cache' })
  res.end(html)
}

const server = http.createServer((req, res) => {
  const path = (req.url ?? '/').split('?')[0]
  if (indexHtml && (path === '/' || path === '/index.html')) return sendIndex(req, res)
  serve(req, res, () => {
    res.statusCode = 404
    res.end('Tidak ditemukan')
  })
})
attachRooms(server)
server.listen(port, '0.0.0.0', () => console.log(`Museum berjalan di http://localhost:${port}`))
