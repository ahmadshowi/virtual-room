import { store, updateSettings } from '../store'
import { playerState } from './playerState'
import { personById, partnerOf } from '../data/exhibition'
import { rememberRoom } from './room'

/**
 * Klien "berdua online". Tersambung sejak tiket (lobi) sampai keluar dari museum.
 * Daftar pemain (nama, karakter, sudah di dalam?) dan obrolan ada di store → memicu render
 * React; gerakan ada di `peerStates` dan dibaca tiap frame tanpa React.
 *
 * Bila server tidak ada (mis. dipasang di hosting statis), status jadi 'offline' dan museum
 * tetap bisa dinikmati sendiri.
 */
const SEND_MS = 100
const CHAT_KEEP = 60 // pesan terakhir yang disimpan di layar

/** id → { target: [x, z, facing, speed, duduk, emote] | null, pos: Vector3 | null } */
export const peerStates = new Map()

let ws = null
let wanted = false
let retry = 0
let retryTimer = 0
let sendTimer = 0
let lastSent = ''
let lastPerson = ''
let everOnline = false
let typingTimer = 0
let typingOn = false

export function connect() {
  if (wanted) return
  wanted = true
  retry = 0
  open()
}

export function disconnect() {
  wanted = false
  clearTimeout(retryTimer)
  clearInterval(sendTimer)
  const old = ws
  ws = null
  old?.close()
  peerStates.clear()
  store.set({ peers: [], netStatus: 'off', typing: {} })
}

function open() {
  clearTimeout(retryTimer)
  if (ws) return
  if (!everOnline) store.set({ netStatus: 'connecting' })
  let sock
  try {
    sock = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws`)
  } catch {
    store.set({ netStatus: 'offline' })
    return
  }
  ws = sock

  sock.onopen = () => {
    if (sock !== ws) return
    const { person } = store.get().settings
    lastPerson = person
    send({ t: 'join', room: store.get().roomCode, name: personById(person).name, person })
  }
  sock.onmessage = (e) => {
    if (sock !== ws) return
    try {
      handle(JSON.parse(e.data))
    } catch {
      /* pesan rusak — abaikan */
    }
  }
  sock.onclose = (e) => {
    if (sock !== ws) return // koneksi lama
    ws = null
    clearInterval(sendTimer)
    peerStates.clear()
    if (e.code === 4001) {
      wanted = false
      store.set({ peers: [], netStatus: 'full', typing: {} })
      return
    }
    // Belum pernah tersambung = kemungkinan besar tidak ada server → mode sendiri
    store.set({ peers: [], netStatus: everOnline ? 'connecting' : 'offline', typing: {} })
    if (wanted) retryTimer = setTimeout(open, Math.min(everOnline ? 8000 : 30000, 800 * 2 ** retry++))
  }
}

function send(msg) {
  if (ws?.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(msg))
    return true
  }
  return false
}

const peerInfo = ({ id, name, person, s }) => ({ id, name, person, inside: !!s })

/** Selama masih di tiket, hindari memakai karakter yang sama dengan pasangan */
function avoidSamePerson(peers) {
  const st = store.get()
  if (st.phase === 'playing') return
  const taken = peers.find((p) => p.person === st.settings.person)
  if (taken) updateSettings({ person: partnerOf(taken.person).id })
}

function handle(m) {
  if (m.t === 'welcome') {
    retry = 0
    everOnline = true
    rememberRoom(m.room)
    peerStates.clear()
    m.peers.forEach((p) => peerStates.set(p.id, { target: p.s, pos: null }))
    const peers = m.peers.map(peerInfo)
    store.set({ netStatus: 'online', peers, roomCode: m.room })
    avoidSamePerson(peers)
    loadHistory(m.room, m.history ?? [])
    // Progres bersama: ambil yang ada di server, lalu kirim punya kita untuk digabung
    if (m.progress) progressHandler?.(m.progress, false)
    send({ t: 'prog', p: store.get().progress })
    lanternHandler?.(m.lanterns ?? [], false)
    lastSent = ''
    clearInterval(sendTimer)
    // Interval, bukan useFrame: tetap terkirim saat modal foto menghentikan render 3D
    sendTimer = setInterval(sendState, SEND_MS)
    sendState()
  } else if (m.t === 'join') {
    peerStates.set(m.peer.id, { target: m.peer.s, pos: null })
    store.set((st) => ({ peers: [...st.peers, peerInfo(m.peer)] }))
    avoidSamePerson([m.peer])
    notice(`${m.peer.name} datang`, 'join')
  } else if (m.t === 'leave') {
    const gone = store.get().peers.find((p) => p.id === m.id)
    peerStates.delete(m.id)
    store.set((st) => ({ peers: st.peers.filter((p) => p.id !== m.id), typing: { ...st.typing, [m.id]: false } }))
    if (gone) notice(`${gone.name} keluar`, 'leave')
  } else if (m.t === 'person') {
    store.set((st) => ({
      peers: st.peers.map((p) => (p.id === m.id ? { ...p, person: m.person, name: personById(m.person).name } : p)),
    }))
    avoidSamePerson([{ person: m.person }])
  } else if (m.t === 'states') {
    for (const [id, s] of m.list) {
      const p = peerStates.get(id) // id sendiri tidak ada di daftar
      if (!p) continue
      const wasInside = !!p.target
      p.target = s
      if (wasInside !== !!s) {
        store.set((st) => ({ peers: st.peers.map((q) => (q.id === id ? { ...q, inside: !!s } : q)) }))
        const peer = store.get().peers.find((q) => q.id === id)
        if (peer && s && store.get().phase === 'playing') notice(`${peer.name} masuk ke museum`, 'join')
      }
    }
  } else if (m.t === 'chat') {
    const person = m.person ?? store.get().peers.find((p) => p.id === m.id)?.person
    if (!person) return
    addChat({ id: `${m.id}-${m.ts}`, from: m.id, name: personById(person).name, person, text: m.text, ts: m.ts, mine: false })
    if (store.get().chatOpen) markChatSeen()
    store.set((st) => ({
      typing: { ...st.typing, [m.id]: false },
      chatUnread: st.chatOpen ? 0 : st.chatUnread + 1,
      bubble: { ...st.bubble, [m.id]: { text: m.text, n: (st.bubble[m.id]?.n ?? 0) + 1 } },
    }))
  } else if (m.t === 'prog') {
    progressHandler?.(m.p, !!m.reset)
  } else if (m.t === 'lant') {
    if (m.l) lanternHandler?.([m.l], !!m.fresh)
  } else if (m.t === 'game') {
    for (const fn of gameListeners) fn(m.d, { id: m.id, person: m.person })
  } else if (m.t === 'typing') {
    store.set((st) => ({ typing: { ...st.typing, [m.id]: !!m.on } }))
  }
}

// ------------------------------------------------------------------ permainan & progres berdua
const gameListeners = new Set()
/** Dengarkan pesan permainan dari pasangan: fn(data, { id, person }). Mengembalikan fungsi berhenti. */
export function onGame(fn) {
  gameListeners.add(fn)
  return () => gameListeners.delete(fn)
}
/** Kirim pesan permainan ke pasangan. false = tidak tersambung. */
export const sendGame = (d) => send({ t: 'game', d })

let progressHandler = null
/** lib/challengeActions mendaftarkan cara menerapkan progres dari server */
export function setProgressHandler(fn) {
  progressHandler = fn
}
/** Kirim progres lokal (digabung di server); reset = mulai ulang untuk berdua */
export const sendProgress = (p, reset = false) => send({ t: 'prog', p, reset })

let lanternHandler = null
/** lib/lanterns mendaftarkan cara menerima lampion: fn(list, fresh) */
export function setLanternHandler(fn) {
  lanternHandler = fn
}
/** Kirim lampion; sync = kiriman ulang lampion lama yang belum ada di server */
export const sendLantern = (l, sync = false) => send({ t: 'lant', l, sync })

/** Pasangan sedang online di ruang ini? */
export const partnerOnline = () => store.get().netStatus === 'online' && store.get().peers.length > 0

// ------------------------------------------------------------------ riwayat & sudah dibaca
const seenKey = () => `virtual-museum-chat-seen-${store.get().roomCode}`
function chatSeen() {
  try {
    return Number(localStorage.getItem(seenKey())) || 0
  } catch {
    return 0
  }
}
/** Tandai semua pesan sudah dibaca (dipanggil saat panel obrolan dibuka) */
export function markChatSeen() {
  try {
    localStorage.setItem(seenKey(), String(Date.now()))
  } catch {
    /* abaikan */
  }
}

/** Pesan yang tersimpan di server (termasuk yang dikirim sebelum kita datang) */
function loadHistory(room, list) {
  const mine = store.get().settings.person
  const chat = list.map((h, i) => ({
    id: `h-${h.ts}-${i}`,
    from: h.person === mine ? 'me' : `p-${h.person}`,
    name: personById(h.person).name,
    person: h.person,
    text: h.text,
    ts: h.ts,
    mine: h.person === mine,
  }))
  const seen = chatSeen()
  const unread = store.get().chatOpen ? 0 : chat.filter((c) => !c.mine && c.ts > seen).length
  store.set({ chat: chat.slice(-CHAT_KEEP), chatUnread: unread })
  if (unread) notice(`${unread} pesan dari ${partnerOf(mine).name}`, 'join')
}

function addChat(msg) {
  store.set((st) => ({ chat: [...st.chat, msg].slice(-CHAT_KEEP) }))
}

function notice(title, kind) {
  store.set((s) => ({ netToast: { title, kind, n: (s.netToast?.n ?? 0) + 1 } }))
}

/** Kirim pesan obrolan. Mengembalikan false bila tidak tersambung. */
export function sendChat(raw) {
  const text = String(raw).replace(/\s+/g, ' ').trim().slice(0, 280)
  if (!text) return false
  if (!send({ t: 'chat', text })) return false
  setTyping(false)
  const { person } = store.get().settings
  const ts = Date.now()
  addChat({ id: `me-${ts}`, from: 'me', name: personById(person).name, person, text, ts, mine: true })
  store.set((st) => ({ bubble: { ...st.bubble, me: { text, n: (st.bubble.me?.n ?? 0) + 1 } } }))
  return true
}

/** Kabari pasangan bahwa kita sedang mengetik (padam sendiri setelah 4 detik diam) */
export function setTyping(on) {
  clearTimeout(typingTimer)
  if (on) typingTimer = setTimeout(() => setTyping(false), 4000)
  if (on === typingOn) return
  typingOn = on
  send({ t: 'typing', on })
}

const r = (v) => Math.round(v * 1000) / 1000

function sendState() {
  const p = playerState
  const st = store.get()
  const { person } = st.settings
  if (person !== lastPerson) {
    lastPerson = person
    send({ t: 'person', person })
  }
  // Masih di tiket = belum terlihat di museum
  const s = st.phase === 'playing' ? [r(p.position.x), r(p.position.z), r(p.facing), r(p.speed), p.seat ? 1 : 0, p.emote?.name ?? null] : null
  const key = JSON.stringify(s)
  if (key === lastSent) return
  lastSent = key
  send({ t: 's', s })
}

/** Ada pemain lain yang sedang menempati titik ini? (dipakai saat memilih dudukan) */
export function isSpotTaken(pos, radius = 0.5) {
  for (const { target } of peerStates.values()) {
    if (target?.[4] && Math.hypot(target[0] - pos.x, target[1] - pos.z) < radius) return true
  }
  return false
}
