import { randomUUID } from 'node:crypto'
import { WebSocketServer } from 'ws'

/**
 * Server ruangan: meneruskan gerakan dan obrolan antara dua orang di ruang yang sama.
 * Obrolan disimpan SEMENTARA di memori (bukan disk) supaya pesan sampai walau pasangan belum
 * datang; hilang setelah HISTORY_TTL_MS tanpa aktivitas atau saat server dimulai ulang.
 */
export const MAX_PLAYERS = 2 // per ruang: museum ini untuk berdua
const MAX_CONNECTIONS = 200
const TICK_MS = 100
const PING_MS = 20000
const JOIN_TIMEOUT_MS = 5000
const MAX_MSG_PER_SEC = 40
const CHAT_MAX = 280 // karakter per pesan
const CHAT_GAP_MS = 250 // jeda minimum antarpesan obrolan
const HISTORY_MAX = 80 // pesan yang diingat per ruang
const HISTORY_TTL_MS = 3 * 24 * 3600 * 1000 // ruang tanpa aktivitas selama ini dilupakan
const HISTORY_ROOMS_MAX = 2000
const LANTERN_MAX = 40 // lampion harapan per ruang
const LANTERN_TTL_MS = 30 * 24 * 3600 * 1000
const PEOPLE = ['a', 'b'] // id di src/data/exhibition.js

const cleanRoom = (v) =>
  String(v ?? '').toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 24) || 'utama'
const cleanName = (v) =>
  Array.from(String(v ?? '').replace(/[\p{C}\s]+/gu, ' ').trim()).slice(0, 16).join('') || 'Tamu'
/** Teks obrolan: tanpa karakter kontrol (baris baru diganti spasi), dipangkas */
const cleanChat = (v) =>
  Array.from(String(v ?? '').replace(/[\p{C}]+/gu, ' ').replace(/ {2,}/g, ' ').trim()).slice(0, CHAT_MAX).join('')
const cleanPerson = (v) => (PEOPLE.includes(v) ? v : PEOPLE[0])

/** [x, z, arah hadap, kecepatan, duduk 0/1, emote | null] */
function cleanState(s) {
  if (!Array.isArray(s) || s.length !== 6) return null
  if (!s.slice(0, 4).every(Number.isFinite)) return null
  const lim = (v, m) => Math.max(-m, Math.min(m, v))
  const emote = typeof s[5] === 'string' && /^[A-Za-z]{1,16}$/.test(s[5]) ? s[5] : null
  // z: museum -12..12 + Taman Bintang di utara (sampai -24)
  return [lim(s[0], 18), Math.max(-24.5, Math.min(12, s[1])), lim(s[2], 1000), Math.max(0, lim(s[3], 6)), s[4] ? 1 : 0, emote]
}

/** Lampion harapan: { id, person, name, text, ts, x, z, h } */
function cleanLantern(l, me) {
  if (!l || typeof l !== 'object' || typeof l.id !== 'string' || !/^[a-z0-9]{6,20}$/.test(l.id)) return null
  const text = cleanChat(l.text).slice(0, 90)
  if (!text || ![l.x, l.z, l.h].every(Number.isFinite)) return null
  const lim = (v, lo, hi) => Math.max(lo, Math.min(hi, v))
  const ts = Number.isFinite(l.ts) && l.ts > 1.6e12 && l.ts <= Date.now() + 60000 ? l.ts : Date.now()
  const person = PEOPLE.includes(l.person) ? l.person : me.person
  return { id: l.id, person, name: l.name ? cleanName(l.name) : me.name, text, ts, x: lim(l.x, -17.4, 17.4), z: lim(l.z, -23.4, 11.4), h: lim(l.h, 3.2, 4.2) }
}

const BOOL_KEYS = ['quiz', 'puzzle', 'timeline', 'chestOpened']
/** Progres yang dikirim klien: { envelopes: [id…], quiz, puzzle, timeline, chestOpened } */
function cleanProgress(p) {
  const out = { envelopes: [] }
  if (!p || typeof p !== 'object') p = {}
  if (Array.isArray(p.envelopes))
    out.envelopes = [...new Set(p.envelopes.filter((e) => typeof e === 'string' && /^[a-z0-9-]{1,24}$/.test(e)))].slice(0, 30)
  for (const k of BOOL_KEYS) out[k] = !!p[k]
  return out
}
/** Gabungan: amplop digabung (urutan ditemukan dipertahankan), status selesai di-OR */
function mergeProgress(a, b) {
  if (!a) return b
  const out = { envelopes: [...a.envelopes, ...b.envelopes.filter((e) => !a.envelopes.includes(e))].slice(0, 30) }
  for (const k of BOOL_KEYS) out[k] = a[k] || b[k]
  return out
}

/** Pasang server WebSocket di path /ws pada server HTTP mana pun (produksi atau Vite) */
export function attachRooms(httpServer) {
  const wss = new WebSocketServer({ noServer: true, maxPayload: 4096 }) // 4 KB: cukup untuk goresan gambar
  const rooms = new Map() // kode → Map(id → pemain)
  const history = new Map() // kode → { msgs: [{ person, name, text, ts }], touched }
  const progress = new Map() // kode → progres tantangan bersama (lihat mergeProgress)
  const lanterns = new Map() // kode → { list: [lampion], touched }

  httpServer.on('upgrade', (req, socket, head) => {
    // Upgrade lain (mis. HMR Vite) bukan urusan server ini
    if (req.url.split('?')[0] !== '/ws') return
    if (wss.clients.size >= MAX_CONNECTIONS) return socket.destroy()
    wss.handleUpgrade(req, socket, head, (ws) => wss.emit('connection', ws))
  })

  const send = (ws, msg) => ws.readyState === ws.OPEN && ws.send(JSON.stringify(msg))
  const broadcast = (room, msg, exceptId) => {
    for (const p of room.values()) if (p.id !== exceptId) send(p.ws, msg)
  }
  const info = (p) => ({ id: p.id, name: p.name, person: p.person, s: p.s })

  wss.on('connection', (ws) => {
    let me = null
    let room = null
    let code = null
    let count = 0
    let windowStart = Date.now()
    let lastChat = 0
    ws.alive = true
    ws.on('pong', () => (ws.alive = true))
    ws.on('error', () => {})
    const joinTimer = setTimeout(() => !me && ws.terminate(), JOIN_TIMEOUT_MS)

    ws.on('message', (raw) => {
      const now = Date.now()
      if (now - windowStart > 1000) {
        windowStart = now
        count = 0
      }
      if (++count > MAX_MSG_PER_SEC) return ws.terminate()

      let m
      try {
        m = JSON.parse(raw)
      } catch {
        return
      }
      if (!m || typeof m !== 'object') return

      if (m.t === 'join' && !me) {
        code = cleanRoom(m.room)
        const existing = rooms.get(code)
        if (existing && existing.size >= MAX_PLAYERS) return ws.close(4001, 'penuh')
        room = existing ?? new Map()
        rooms.set(code, room)
        me = { id: randomUUID(), ws, name: cleanName(m.name), person: cleanPerson(m.person), s: null, dirty: false }
        clearTimeout(joinTimer)
        send(ws, { t: 'welcome', id: me.id, room: code, peers: [...room.values()].map(info), history: history.get(code)?.msgs ?? [], progress: progress.get(code) ?? null, lanterns: lanterns.get(code)?.list ?? [] })
        broadcast(room, { t: 'join', peer: info(me) })
        room.set(me.id, me)
      } else if (m.t === 's' && me) {
        // null = masih di tiket (belum masuk museum)
        const s = m.s === null ? null : cleanState(m.s)
        if (s || m.s === null) {
          me.s = s
          me.dirty = true
        }
      } else if (m.t === 'chat' && me) {
        const text = cleanChat(m.text)
        if (!text || now - lastChat < CHAT_GAP_MS) return
        lastChat = now
        let h = history.get(code)
        if (!h) {
          if (history.size >= HISTORY_ROOMS_MAX) history.delete(history.keys().next().value) // yang paling lama
          h = { msgs: [], touched: now }
          history.set(code, h)
        }
        h.msgs.push({ person: me.person, name: me.name, text, ts: now })
        if (h.msgs.length > HISTORY_MAX) h.msgs.shift()
        h.touched = now
        broadcast(room, { t: 'chat', id: me.id, person: me.person, text, ts: now }, me.id)
      } else if (m.t === 'game' && me && m.d && typeof m.d === 'object') {
        // Permainan berdua (sinkron, tebak gambar, peti): server hanya meneruskan
        broadcast(room, { t: 'game', id: me.id, person: me.person, d: m.d }, me.id)
      } else if (m.t === 'prog' && me) {
        // Progres tantangan dikerjakan bareng: gabungkan lalu kirim ke semua
        const merged = m.reset ? cleanProgress(m.p) : mergeProgress(progress.get(code), cleanProgress(m.p))
        progress.set(code, merged)
        broadcast(room, { t: 'prog', p: merged, reset: !!m.reset })
      } else if (m.t === 'lant' && me) {
        // Lampion harapan: disimpan (sementara, di memori) lalu diteruskan ke pasangan
        const l = cleanLantern(m.l, me)
        if (!l) return
        let box = lanterns.get(code)
        if (!box) lanterns.set(code, (box = { list: [], touched: now }))
        if (box.list.some((x) => x.id === l.id)) return
        box.list.push(l)
        box.list.sort((a, b) => a.ts - b.ts)
        if (box.list.length > LANTERN_MAX) box.list.shift()
        box.touched = now
        broadcast(room, { t: 'lant', l, fresh: !m.sync }, me.id)
      } else if (m.t === 'typing' && me) {
        broadcast(room, { t: 'typing', id: me.id, on: !!m.on }, me.id)
      } else if (m.t === 'person' && me) {
        me.person = cleanPerson(m.person)
        broadcast(room, { t: 'person', id: me.id, person: me.person }, me.id)
      }
    })

    ws.on('close', () => {
      clearTimeout(joinTimer)
      if (!me) return
      room.delete(me.id)
      broadcast(room, { t: 'leave', id: me.id })
      if (room.size === 0 && rooms.get(code) === room) rooms.delete(code)
    })
  })

  // Gabungkan semua gerakan satu ruang jadi satu pesan per tick
  const tick = setInterval(() => {
    for (const room of rooms.values()) {
      const moved = []
      for (const p of room.values()) {
        if (!p.dirty) continue
        p.dirty = false
        moved.push([p.id, p.s])
      }
      if (moved.length) broadcast(room, { t: 'states', list: moved })
    }
  }, TICK_MS)

  // Buang koneksi mati (HP terkunci, Wi-Fi putus)
  const ping = setInterval(() => {
    for (const ws of wss.clients) {
      if (!ws.alive) {
        ws.terminate()
        continue
      }
      ws.alive = false
      ws.ping()
    }
  }, PING_MS)

  // Lupakan obrolan ruang yang sudah lama sepi
  const sweep = setInterval(() => {
    const cutoff = Date.now() - HISTORY_TTL_MS
    for (const [code, h] of history) if (h.touched < cutoff && !rooms.has(code)) history.delete(code)
    for (const code of progress.keys()) if (!rooms.has(code) && !history.has(code)) progress.delete(code)
    const lCut = Date.now() - LANTERN_TTL_MS
    for (const [code, box] of lanterns) if (box.touched < lCut && !rooms.has(code)) lanterns.delete(code)
  }, 3600 * 1000)

  const stop = () => {
    clearInterval(sweep)
    clearInterval(tick)
    clearInterval(ping)
    for (const ws of wss.clients) ws.terminate()
  }
  httpServer.on('close', stop)
  return { rooms, stop }
}
