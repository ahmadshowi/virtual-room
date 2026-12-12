/**
 * Kode ruang berdua. Tiap pasangan dapat kode acak sendiri (bukan satu ruang untuk semua),
 * disimpan di browser dan dibagikan lewat tautan undangan ?ruang=kode.
 */
const ROOM_KEY = 'ruang' // ?ruang=kode di alamat
const SAVED_KEY = 'virtual-museum-room-v1'

export const cleanRoomCode = (v) => String(v ?? '').toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 24)

function randomCode() {
  const abc = 'abcdefghjkmnpqrstuvwxyz23456789' // tanpa huruf/angka yang mirip
  const bytes = crypto.getRandomValues(new Uint8Array(8))
  return Array.from(bytes, (b) => abc[b % abc.length]).join('')
}

/** Kode dari tautan undangan, lalu yang tersimpan, lalu kode baru */
export function initialRoom() {
  const fromUrl = cleanRoomCode(new URLSearchParams(location.search).get(ROOM_KEY))
  if (fromUrl) return fromUrl
  try {
    const saved = cleanRoomCode(localStorage.getItem(SAVED_KEY))
    if (saved) return saved
  } catch {
    /* localStorage tidak tersedia */
  }
  return randomCode()
}

export function rememberRoom(code) {
  try {
    localStorage.setItem(SAVED_KEY, code)
  } catch {
    /* abaikan */
  }
  // Alamat di bilah browser = tautan undangan, supaya gampang dibagikan ulang
  const url = inviteUrl(code, false)
  if (url !== location.href) window.history.replaceState(null, '', url)
}

// Saat dev dibuka lewat localhost, link undangan pakai alamat Wi-Fi Mac agar bisa dibuka dari HP
const isLocalhost = ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname)
let lanHost = null
if (import.meta.env.DEV && isLocalhost) {
  fetch('/__lan')
    .then((r) => r.json())
    .then((d) => (lanHost = d.ip))
    .catch(() => {})
}

/** Tautan undangan ke ruang ini */
export function inviteUrl(code, forSharing = true) {
  const url = new URL(location.href)
  url.hash = ''
  if (lanHost && forSharing) url.hostname = lanHost
  url.searchParams.set(ROOM_KEY, code)
  return url.toString()
}
