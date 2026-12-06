import { store } from '../store'
import { challenges } from '../data/challenges'
import { personById } from '../data/exhibition'
import { onGame, sendGame, partnerOnline } from './net'
import { toast, setDuoHandler } from './challengeActions'
import { playChime, playUiClick } from './audio'

/**
 * Permainan berdua lewat ruang online: "Seberapa Sinkron?" dan "Tebak Gambar", plus sinyal
 * peti dua kunci. Server hanya meneruskan pesan; tiap klien menjalankan aturan yang sama.
 *
 * store.duo:
 *   null
 *   { game, phase: 'waiting' }                                   menunggu pasangan menerima
 *   { game: 'sync', phase: 'play' | 'done', i, mine: {}, theirs: {} }
 *   { game: 'draw', phase: 'pick' | 'draw' | 'won' | 'revealed', drawer: bool,
 *     choices?, answer?, len, guesses: [{ text, ts }], v }
 * store.duoInvite: null | { game, from }   undangan dari pasangan
 */
export const GAME_TITLE = { sync: challenges.sync.title, draw: challenges.draw.title }

setDuoHandler((game) => inviteDuo(game))

const partnerName = () => store.get().peers[0]?.name ?? 'Pasanganmu'
const setDuo = (patch) => store.set((s) => ({ duo: s.duo ? { ...s.duo, ...patch } : null }))

// ------------------------------------------------------------------ undangan
export function inviteDuo(game) {
  document.exitPointerLock?.()
  if (!partnerOnline()) {
    toast(GAME_TITLE[game], 'Permainan ini dimainkan berdua. Ajak pasanganmu masuk dulu lewat tombol Undang.')
    return
  }
  playUiClick()
  sendGame({ g: 'invite', game })
  store.set({ duo: { game, phase: 'waiting' }, duoInvite: null })
}

export function acceptInvite() {
  const inv = store.get().duoInvite
  if (!inv) return
  document.exitPointerLock?.()
  playUiClick()
  sendGame({ g: 'accept', game: inv.game })
  start(inv.game, false)
}

export function declineInvite() {
  const inv = store.get().duoInvite
  if (!inv) return
  sendGame({ g: 'decline', game: inv.game })
  store.set({ duoInvite: null })
}

/** Keluar dari permainan (pasangan diberi tahu) */
export function quitDuo() {
  if (!store.get().duo) return
  sendGame({ g: 'quit' })
  store.set({ duo: null })
}

function start(game, host) {
  store.set({ duoInvite: null, activeGame: null, progressOpen: false })
  if (game === 'sync') store.set({ duo: { game, phase: 'play', i: 0, mine: {}, theirs: {} } })
  else if (game === 'draw') beginDrawRound(host)
}

// ------------------------------------------------------------------ Seberapa Sinkron?
export function syncPick(choice) {
  const d = store.get().duo
  if (d?.game !== 'sync' || d.phase !== 'play' || d.mine[d.i] !== undefined) return
  playUiClick()
  sendGame({ g: 'sync', i: d.i, pick: choice })
  setDuo({ mine: { ...d.mine, [d.i]: choice } })
  maybeReveal()
}

let revealTimer = 0
function maybeReveal() {
  const d = store.get().duo
  if (d?.game !== 'sync' || d.mine[d.i] === undefined || d.theirs[d.i] === undefined) return
  if (d.mine[d.i] === d.theirs[d.i]) playChime()
  clearTimeout(revealTimer)
  // Jawaban terbuka, lalu lanjut sendiri
  revealTimer = setTimeout(() => {
    const cur = store.get().duo
    if (cur?.game !== 'sync') return
    if (cur.i + 1 < challenges.sync.questions.length) setDuo({ i: cur.i + 1 })
    else setDuo({ phase: 'done' })
  }, 2600)
}

export function syncScore(d) {
  const qs = challenges.sync.questions
  const same = qs.filter((_, i) => d.mine[i] !== undefined && d.mine[i] === d.theirs[i]).length
  return { same, total: qs.length, pct: Math.round((same / qs.length) * 100) }
}

// ------------------------------------------------------------------ Tebak Gambar
/** Goresan gambar ronde ini: [{ c: warna, w: tebal, p: [x, y, x, y, …] }] dalam koordinat 0..1000 × 0..750 */
export let strokes = []
export const DRAW_W = 1000
export const DRAW_H = 750
export const COLORS = ['#2b241e', '#c0392b', '#2f6fb0', '#3f8f5a', '#e0a526', '#ffffff']

const bump = () => setDuo({ v: (store.get().duo?.v ?? 0) + 1 })

function pickWords(n = 3) {
  const words = [...challenges.draw.words]
  for (let i = words.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[words[i], words[j]] = [words[j], words[i]]
  }
  return words.slice(0, n)
}

function beginDrawRound(drawer) {
  strokes = []
  store.set({
    duo: { game: 'draw', phase: drawer ? 'pick' : 'wait', drawer, choices: drawer ? pickWords() : null, answer: null, len: 0, guesses: [], v: 0 },
  })
}

export function chooseWord(word) {
  playUiClick()
  sendGame({ g: 'draw', a: 'start', len: word.length, mask: word.replace(/[^ ]/g, '_') })
  setDuo({ phase: 'draw', answer: word, len: word.length })
}

/** Penggambar menambah titik ke goresan (lokal + dikirim per kelompok) */
let outbox = null
let flushTimer = 0
export function beginStroke(c, w, x, y) {
  const s = { c, w, p: [x, y] }
  strokes.push(s)
  flush() // kirim sisa goresan sebelumnya dulu, jangan tertimpa
  outbox = { n: true, c, w, p: [x, y] }
  scheduleFlush()
  bump()
}
export function extendStroke(x, y) {
  const s = strokes[strokes.length - 1]
  if (!s) return
  s.p.push(x, y)
  if (!outbox) outbox = { n: false, p: [] }
  outbox.p.push(x, y)
  if (outbox.p.length > 120) flush()
  else scheduleFlush()
  bump()
}
function scheduleFlush() {
  if (!flushTimer) flushTimer = setTimeout(flush, 50)
}
function flush() {
  clearTimeout(flushTimer)
  flushTimer = 0
  if (!outbox) return
  sendGame({ g: 'draw', a: 'pts', ...outbox })
  outbox = null
}
export function clearDrawing() {
  flush()
  strokes = []
  sendGame({ g: 'draw', a: 'clear' })
  bump()
}

const norm = (t) => String(t).toLowerCase().normalize('NFKD').replace(/[^a-z0-9]/g, '')

export function sendGuess(text) {
  const t = String(text).trim().slice(0, 40)
  if (!t) return
  sendGame({ g: 'draw', a: 'guess', text: t })
  const d = store.get().duo
  setDuo({ guesses: [...(d?.guesses ?? []), { text: t, ts: Date.now(), mine: true }].slice(-12) })
}

export function revealAnswer() {
  const d = store.get().duo
  if (!d?.answer) return
  flush()
  sendGame({ g: 'draw', a: 'reveal', answer: d.answer })
  finishDraw('revealed', d.answer)
}

/** Ganti peran: yang tadi menebak sekarang menggambar */
export function swapRoles() {
  const d = store.get().duo
  if (!d) return
  sendGame({ g: 'draw', a: 'swap' })
  beginDrawRound(!d.drawer)
}

function finishDraw(phase, answer) {
  setDuo({ phase, answer })
  // Gambar terakhir dipajang di kuda-kuda 3D
  store.set({ lastDrawing: { strokes: strokes.map((s) => ({ ...s, p: [...s.p] })), answer, n: (store.get().lastDrawing?.n ?? 0) + 1 } })
  if (phase === 'won') playChime([523.25, 659.25, 783.99, 1046.5])
}

// ------------------------------------------------------------------ pesan dari pasangan
const valid = (n, lo, hi) => Number.isFinite(n) && n >= lo && n <= hi

onGame((d, from) => {
  const st = store.get()
  const name = personById(from.person).name
  if (d.g === 'invite' && GAME_TITLE[d.game]) {
    // Sama-sama mengundang permainan yang sama = langsung mulai
    if (st.duo?.phase === 'waiting' && st.duo.game === d.game) {
      sendGame({ g: 'accept', game: d.game })
      start(d.game, from.person > st.settings.person)
      return
    }
    if (st.duo) return sendGame({ g: 'decline', game: d.game, busy: true })
    store.set({ duoInvite: { game: d.game, from: name } })
    playChime([783.99, 987.77])
  } else if (d.g === 'accept') {
    if (st.duo?.phase === 'waiting' && st.duo.game === d.game) start(d.game, true)
  } else if (d.g === 'decline') {
    if (st.duo?.phase === 'waiting') {
      store.set({ duo: null })
      toast(GAME_TITLE[d.game] ?? 'Permainan', d.busy ? `${name} lagi main yang lain.` : `${name} bilang nanti dulu.`)
    }
  } else if (d.g === 'quit') {
    if (st.duo) {
      store.set({ duo: null })
      toast('Permainan selesai', `${name} keluar dari permainan.`)
    }
    if (st.duoInvite) store.set({ duoInvite: null })
  } else if (d.g === 'sync') {
    const cur = st.duo
    if (cur?.game !== 'sync' || !valid(d.i, 0, 50) || !valid(d.pick, 0, 9)) return
    setDuo({ theirs: { ...cur.theirs, [d.i]: d.pick } })
    maybeReveal()
  } else if (d.g === 'draw') {
    const cur = st.duo
    if (cur?.game !== 'draw') return
    if (d.a === 'start' && !cur.drawer) {
      strokes = []
      setDuo({ phase: 'draw', len: valid(d.len, 1, 40) ? d.len : 0, mask: typeof d.mask === 'string' ? d.mask.slice(0, 40) : '', guesses: [] })
      bump()
    } else if (d.a === 'pts' && !cur.drawer && Array.isArray(d.p)) {
      const pts = d.p.filter((v, k) => valid(v, -50, k % 2 ? DRAW_H + 50 : DRAW_W + 50)).slice(0, 400)
      if (d.n) strokes.push({ c: valid(d.c, 0, COLORS.length - 1) ? d.c : 0, w: valid(d.w, 1, 60) ? d.w : 8, p: pts })
      else strokes[strokes.length - 1]?.p.push(...pts)
      bump()
    } else if (d.a === 'clear' && !cur.drawer) {
      strokes = []
      bump()
    } else if (d.a === 'guess' && cur.drawer && typeof d.text === 'string') {
      const text = d.text.slice(0, 40)
      setDuo({ guesses: [...cur.guesses, { text, ts: Date.now(), mine: false }].slice(-12) })
      if (cur.phase === 'draw' && cur.answer && norm(text) === norm(cur.answer)) {
        flush()
        sendGame({ g: 'draw', a: 'win', answer: cur.answer })
        finishDraw('won', cur.answer)
      } else playUiClick()
    } else if ((d.a === 'win' || d.a === 'reveal') && !cur.drawer && typeof d.answer === 'string') {
      finishDraw(d.a === 'win' ? 'won' : 'revealed', d.answer.slice(0, 40))
    } else if (d.a === 'swap') {
      beginDrawRound(!cur.drawer)
    }
  } else if (d.g === 'chest' && d.a === 'unlock') {
    // Pasangan sudah memecahkan kata rahasia → ikut terbuka
    if (st.activeGame === 'chest' && st.chestStage === 'lock') store.set({ chestStage: 'opening' })
  }
})

/** Pasangan keluar ruangan → permainan berhenti */
let lastPeers = 0
store.subscribe(() => {
  const n = store.get().peers.length
  if (n < lastPeers) {
    if (store.get().duo) {
      store.set({ duo: null })
      toast('Permainan selesai', `${partnerName()} keluar dari museum.`)
    }
    if (store.get().duoInvite) store.set({ duoInvite: null })
  }
  lastPeers = n
})
