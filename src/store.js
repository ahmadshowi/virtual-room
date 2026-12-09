import { useSyncExternalStore } from 'react'
import { isTouchDevice } from './lib/input'
import { loadProgress } from './lib/progress'
import { initialRoom } from './lib/room'

/**
 * Store global minimalis (tanpa library tambahan).
 * Komponen hanya re-render bila bagian state yang dipilihnya berubah,
 * sehingga loop 3D (useFrame) tidak memicu render ulang React.
 */
function createStore(initial) {
  let state = initial
  const listeners = new Set()
  const get = () => state
  const set = (partial) => {
    const next = typeof partial === 'function' ? partial(state) : partial
    let changed = false
    for (const k in next) if (!Object.is(state[k], next[k])) changed = true
    if (!changed) return
    state = { ...state, ...next }
    listeners.forEach((l) => l())
  }
  const subscribe = (l) => {
    listeners.add(l)
    return () => listeners.delete(l)
  }
  return { get, set, subscribe }
}

const SETTINGS_KEY = 'virtual-museum-settings-v1'
const defaultSettings = {
  quality: isTouchDevice ? 'low' : 'medium', // 'low' | 'medium' | 'high' — HP mulai dari 'low'
  sound: true,
  music: true,
  sensitivity: 1, // 0.4 .. 2
  invertY: false,
  showFps: false,
  person: 'a', // id orang di data/exhibition.js → karakter yang dikendalikan
  together: false, // mode berdua: orang satunya ikut menemani
  ambience: 'siang', // 'siang' | 'senja' | 'malam' (lib/ambience.js)
}

function loadSettings() {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY)
    if (raw) return { ...defaultSettings, ...JSON.parse(raw) }
  } catch {
    /* localStorage tidak tersedia — pakai default */
  }
  return { ...defaultSettings }
}

export const store = createStore({
  /** 'loading' → 'intro' → 'menu' → 'playing' */
  phase: 'loading',
  /** Waktu (performance.now) intro sinematik dimulai; null = masih di layar "Ketuk untuk masuk" */
  introStart: null,
  coreReady: false,
  room: 'Aula Utama',
  roomKey: null,
  nearbyPhotoId: null,
  /** Bangku terdekat yang bisa diduduki ('id:sisi') & status duduk */
  nearbySeat: null,
  seated: false,
  /** Permintaan emote dari UI/keyboard: { id, n } — n naik setiap permintaan */
  emoteRequest: null,
  /** Tantangan: objek interaktif terdekat, permainan yang terbuka, progres, notifikasi */
  nearbyThing: null,
  activeGame: null, // null | 'quiz' | 'puzzle' | 'timeline' | 'chest'
  progressOpen: false,
  /** Tahap pembukaan peti (components/ui/ChestReveal.jsx): null | 'lock' | 'opening' | 'montage' | … */
  chestStage: null,
  progress: loadProgress(),
  toast: null, // { title, body, n }
  /** Photo booth: kamera di depan karakter; boothShot naik tiap jepretan, boothPhoto = hasil (data URL) */
  booth: false,
  boothShot: 0,
  boothPhoto: null,
  openPhotoId: null,
  pointerLocked: false,
  settingsOpen: false,
  helpHidden: false,
  /** Kontrol layar sentuh aktif (joystick + geser untuk melihat) */
  touch: isTouchDevice,
  settings: loadSettings(),
  /** Berdua online (lib/net.js): pasangan [{ id, name, person, inside }], status, kode ruang */
  peers: [],
  netStatus: 'off', // 'off' | 'connecting' | 'online' | 'offline' | 'full'
  netToast: null, // { title, kind, n }
  roomCode: initialRoom(),
  /** Obrolan: [{ id, from, name, person, text, ts, mine }], panel, belum dibaca, sedang mengetik, balon teks */
  chat: [],
  chatOpen: false,
  chatUnread: 0,
  typing: {}, // id → bool
  bubble: {}, // id pengirim ('me' = diri sendiri) → { text, n }
  /** Permainan berdua (lib/duo.js): sesi aktif, undangan masuk, gambar terakhir untuk kuda-kuda */
  duo: null,
  duoInvite: null,
  lastDrawing: null,
  /** Tumpuan peti dua kunci yang sedang diinjak: { a: bool, b: bool } */
  plates: {},
  /** Tab sedang tidak dilihat → render & musik dijeda (hemat baterai) */
  hidden: typeof document !== 'undefined' && document.hidden,
  /** Tur sinematik / mode rekam: { start } (performance.now) atau null */
  tour: null,
  /** Lampion harapan (lib/lanterns.js): [{ id, person, name, text, ts, x, z, h }] & panelnya */
  lanterns: [],
  lanternOpen: false,
  fountainToss: 0,
})

export function useStore(selector) {
  return useSyncExternalStore(store.subscribe, () => selector(store.get()))
}

export function updateSettings(patch) {
  const settings = { ...store.get().settings, ...patch }
  store.set({ settings })
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings))
  } catch {
    /* abaikan */
  }
}

/** True bila pemain boleh bergerak (tidak ada modal / menu terbuka) */
export function canControl() {
  const s = store.get()
  return s.phase === 'playing' && !s.openPhotoId && !s.settingsOpen && !s.booth && !s.activeGame && !s.duo && !s.tour && !s.lanternOpen
}

/** Minta karakter memutar emote (lihat lib/emotes.js) */
export function requestEmote(id) {
  const n = (store.get().emoteRequest?.n ?? 0) + 1
  store.set({ emoteRequest: { id, n } })
}
