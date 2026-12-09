import { store } from '../store'
import { personById } from '../data/exhibition'
import { HALL, GARDEN } from '../data/museumLayout'
import { playerState } from './playerState'
import { setLanternHandler, sendLantern } from './net'
import { toast } from './challengeActions'
import { playChime } from './audio'

/**
 * Lampion harapan: tulis satu harapan, lampion menyala naik dari tempatmu berdiri lalu
 * melayang di dekat plafon. Lampion pasangan muncul langsung (berdua online) dan semuanya
 * tersimpan — di browser (per kode ruang) dan di server ruangan — jadi tetap ada saat kembali.
 */
export const LANTERN_TEXT_MAX = 90
const KEEP = 40
const RISE_MS = 7000 // lama lampion baru naik sampai ke plafon

const key = () => `virtual-museum-lanterns-${store.get().roomCode}`

function load() {
  try {
    const list = JSON.parse(localStorage.getItem(key()) || '[]')
    return Array.isArray(list) ? list : []
  } catch {
    return []
  }
}
function save(list) {
  try {
    localStorage.setItem(key(), JSON.stringify(list))
  } catch {
    /* abaikan */
  }
}

/** Gabungkan, urutkan menurut waktu, simpan; `born` = kapan lampion mulai naik (hanya yang baru) */
function merge(incoming, fresh) {
  loadLanterns()
  const cur = store.get().lanterns
  const have = new Set(cur.map((l) => l.id))
  const add = incoming.filter((l) => l && !have.has(l.id)).map((l) => (fresh ? { ...l, born: performance.now() } : l))
  if (!add.length) return []
  const list = [...cur, ...add].sort((a, b) => a.ts - b.ts).slice(-KEEP)
  store.set({ lanterns: list })
  save(list.map(({ born, ...l }) => l))
  return add
}

/** Muat lampion tersimpan untuk ruang ini (sekali per kode ruang) */
let loadedRoom = null
export function loadLanterns() {
  const room = store.get().roomCode
  if (room === loadedRoom) return
  loadedRoom = room
  store.set({ lanterns: load() })
}

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v))
const newId = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4)

export function releaseLantern(raw) {
  const text = String(raw).replace(/\s+/g, ' ').trim().slice(0, LANTERN_TEXT_MAX)
  if (!text) return false
  const st = store.get()
  const person = st.settings.person
  const p = playerState.position
  // Naik di depan karakter (terlihat dari kamera di belakangnya), menjauh dari dinding
  const a = Math.random() * Math.PI * 2
  const ahead = 1.8
  const l = {
    id: newId(),
    person,
    name: personById(person).name,
    text,
    ts: Date.now(),
    x: clamp(p.x + Math.cos(a) * 0.35 + playerState.viewDir.x * ahead, HALL.minX + 0.8, HALL.maxX - 0.8),
    z: clamp(p.z + Math.sin(a) * 0.35 + playerState.viewDir.z * ahead, GARDEN.minZ + 0.8, HALL.maxZ - 0.8),
    h: 3.55 + Math.random() * 0.6, // di atas jangkauan kamera orang ketiga
  }
  merge([l], true)
  sendLantern(l)
  playChime([523.25, 659.25, 880])
  store.set({ lanternOpen: false })
  return true
}

/** Sedang naik? (untuk animasi) — 0..1, 1 = sudah sampai */
export function riseProgress(l, now = performance.now()) {
  return l.born ? Math.min(1, (now - l.born) / RISE_MS) : 1
}

// Dari server: saat masuk ruang (daftar lengkap) atau saat pasangan melepas lampion baru
setLanternHandler((list, fresh) => {
  const added = merge(list, fresh)
  if (!fresh) {
    // Lampion yang hanya ada di browser ini (mis. dibuat saat offline) → kirim ke server
    const onServer = new Set(list.map((l) => l.id))
    for (const l of store.get().lanterns) if (!onServer.has(l.id)) sendLantern((({ born, ...x }) => x)(l), true)
    return
  }
  const l = added[0]
  if (l && store.get().phase === 'playing') {
    playChime([659.25, 783.99, 1046.5])
    toast(`${l.name} melepas lampion`, `“${l.text}”`)
  }
})
