import { store } from '../store'
import { challenges } from '../data/challenges'
import { exhibition, personById, partnerOf } from '../data/exhibition'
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
export const GAME_TITLE = {
  sync: challenges.sync.title,
  draw: challenges.draw.title,
  who: challenges.who.title,
  memory: challenges.memory.title,
  cards: challenges.cards.title,
  rps: challenges.rps.title,
  emoji: challenges.emoji.title,
  catch: challenges.catch.title,
}
/** Permainan yang juga bisa dimainkan sendiri bila pasangan belum online */
const SOLO_OK = ['memory', 'cards', 'emoji', 'catch']
/** Permainan "jawab diam-diam, buka bersamaan" (mesinnya sama) */
const SYNC_GAMES = ['sync', 'who']
const me = () => store.get().settings.person

setDuoHandler((game) => inviteDuo(game))

const partnerName = () => store.get().peers[0]?.name ?? 'Pasanganmu'
const setDuo = (patch) => store.set((s) => ({ duo: s.duo ? { ...s.duo, ...patch } : null }))

// ------------------------------------------------------------------ undangan
export function inviteDuo(game) {
  document.exitPointerLock?.()
  if (!partnerOnline()) {
    if (SOLO_OK.includes(game)) {
      playUiClick()
      start(game, true, true)
      return
    }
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
  const d = store.get().duo
  if (!d) return
  if (!d.solo) sendGame({ g: 'quit' })
  store.set({ duo: null })
}

function start(game, host, solo = false) {
  store.set({ duoInvite: null, activeGame: null, progressOpen: false })
  if (SYNC_GAMES.includes(game)) store.set({ duo: { game, phase: 'play', i: 0, mine: {}, theirs: {} } })
  else if (game === 'draw') beginDrawRound(host)
  else if (game === 'rps') store.set({ duo: { game, phase: 'play', round: 0, mine: {}, theirs: {} } })
  else if (game === 'emoji') {
    if (!host) return store.set({ duo: { game, phase: 'deal' } })
    const order = shuffle(challenges.emoji.puzzles.map((_, k) => k)).slice(0, challenges.emoji.rounds)
    if (!solo) sendGame({ g: 'emoji', a: 'deal', order })
    store.set({ duo: { game, phase: 'play', order, i: 0, solved: {}, reveal: false, scores: { a: 0, b: 0 }, solo } })
  } else if (game === 'catch') {
    if (!host) return store.set({ duo: { game, phase: 'deal' } })
    const seed = Math.floor(Math.random() * 2 ** 31)
    if (!solo) sendGame({ g: 'catch', a: 'go', seed })
    goCatch(seed, solo)
  } else if (game === 'memory' || game === 'cards') {
    if (!host) return store.set({ duo: { game, phase: 'deal' } }) // menunggu kartu dikocok pasangan
    const order = game === 'memory' ? shuffle([...memPhotos(), ...memPhotos()].map((_, k) => k % memPhotos().length)) : shuffle(challenges.cards.deck.map((_, k) => k))
    if (!solo) sendGame({ g: game, a: 'deal', order, first: me() })
    deal(game, order, me(), solo)
  }
}

function shuffle(a) {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

function deal(game, order, first, solo) {
  if (game === 'memory') store.set({ duo: { game, phase: 'play', order, open: [], matched: {}, turn: first, moves: 0, scores: { a: 0, b: 0 }, solo, lock: false } })
  else store.set({ duo: { game, phase: 'play', order, i: -1, by: null, solo } })
}

/** Pertanyaan permainan "jawab bersamaan": { q, options } */
export function syncQuestions(game) {
  if (game === 'who') return challenges.who.questions.map((q) => ({ q, options: exhibition.people.map((p) => p.name) }))
  return challenges.sync.questions
}

// ------------------------------------------------------------------ Seberapa Sinkron?
export function syncPick(choice) {
  const d = store.get().duo
  if (!SYNC_GAMES.includes(d?.game) || d.phase !== 'play' || d.mine[d.i] !== undefined) return
  playUiClick()
  sendGame({ g: 'sync', game: d.game, i: d.i, pick: choice })
  setDuo({ mine: { ...d.mine, [d.i]: choice } })
  maybeReveal()
}

let revealTimer = 0
function maybeReveal() {
  const d = store.get().duo
  if (!SYNC_GAMES.includes(d?.game) || d.mine[d.i] === undefined || d.theirs[d.i] === undefined) return
  if (d.mine[d.i] === d.theirs[d.i]) playChime()
  clearTimeout(revealTimer)
  // Jawaban terbuka, lalu lanjut sendiri
  revealTimer = setTimeout(() => {
    const cur = store.get().duo
    if (!SYNC_GAMES.includes(cur?.game)) return
    if (cur.i + 1 < syncQuestions(cur.game).length) setDuo({ i: cur.i + 1 })
    else setDuo({ phase: 'done' })
  }, 2600)
}

export function syncScore(d) {
  const qs = syncQuestions(d.game)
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

// ------------------------------------------------------------------ Memori Foto
/** id foto untuk kartu (data/challenges.js → memory.photoIds) */
export const memPhotos = () => challenges.memory.photoIds
const BEST_KEY = 'virtual-museum-memory-best'
export const memBest = () => Number(localStorage.getItem(BEST_KEY)) || null

function canFlip(d, i) {
  return !d.lock && i < d.order.length && d.open.length < 2 && !d.open.includes(i) && d.matched[i] === undefined
}

/** Buka kartu ke-i (hanya di giliranmu bila berdua) */
export function memFlip(i) {
  const d = store.get().duo
  if (d?.game !== 'memory' || d.phase !== 'play') return
  if (!d.solo && d.turn !== me()) return
  if (!canFlip(d, i)) return
  if (!d.solo) sendGame({ g: 'memory', a: 'flip', i })
  applyFlip(i, me())
}

function applyFlip(i, by) {
  const d = store.get().duo
  const open = [...d.open, i]
  if (open.length < 2) {
    playUiClick()
    return setDuo({ open })
  }
  const moves = d.moves + 1
  const [x, y] = open
  if (d.order[x] === d.order[y]) {
    // Pasangan ketemu: tetap terbuka, yang menemukan boleh lanjut
    const matched = { ...d.matched, [x]: by, [y]: by }
    const scores = { ...d.scores, [by]: (d.scores[by] ?? 0) + 1 }
    const done = Object.keys(matched).length >= d.order.length
    setDuo({ open: [], matched, scores, moves, phase: done ? 'done' : 'play' })
    if (done) {
      playChime([523.25, 659.25, 783.99, 1046.5])
      if (d.solo && (!memBest() || moves < memBest())) {
        try {
          localStorage.setItem(BEST_KEY, String(moves))
        } catch {
          /* abaikan */
        }
        setDuo({ newBest: true })
      }
    } else playChime([659.25, 987.77])
    return
  }
  // Beda: lihat sebentar, lalu tutup & giliran pindah
  setDuo({ open, moves, lock: true })
  setTimeout(() => {
    const cur = store.get().duo
    if (cur?.game !== 'memory') return
    setDuo({ open: [], lock: false, turn: cur.solo ? cur.turn : partnerOf(cur.turn).id })
  }, 1100)
}

// ------------------------------------------------------------------ Suit!
export const RPS = [
  { icon: '✊', name: 'Batu' },
  { icon: '✋', name: 'Kertas' },
  { icon: '✌️', name: 'Gunting' },
]
/** a mengalahkan b? (batu > gunting, kertas > batu, gunting > kertas) */
const beats = (a, b) => (a === 0 && b === 2) || (a === 1 && b === 0) || (a === 2 && b === 1)

/** Kemenangan tiap sisi dari ronde yang sudah dibuka */
export function rpsTally(d) {
  let me = 0
  let them = 0
  for (let r = 0; r <= d.round; r++) {
    const a = d.mine[r]
    const b = d.theirs[r]
    if (a === undefined || b === undefined) continue
    if (beats(a, b)) me++
    else if (beats(b, a)) them++
  }
  return { me, them }
}

/** Hukuman untuk yang kalah — sama di kedua layar (dihitung dari semua pilihan) */
export function rpsDare(d) {
  let sum = 0
  for (const v of [...Object.values(d.mine), ...Object.values(d.theirs)]) sum += v + 1
  const dares = challenges.rps.dares
  return dares[(sum * 7 + d.round) % dares.length]
}

export function rpsPick(k) {
  const d = store.get().duo
  if (d?.game !== 'rps' || d.phase !== 'play' || d.mine[d.round] !== undefined) return
  playUiClick()
  sendGame({ g: 'rps', r: d.round, pick: k })
  setDuo({ mine: { ...d.mine, [d.round]: k } })
  rpsMaybeReveal()
}

let rpsTimer = 0
function rpsMaybeReveal() {
  const d = store.get().duo
  if (d?.game !== 'rps' || d.mine[d.round] === undefined || d.theirs[d.round] === undefined) return
  const a = d.mine[d.round]
  const b = d.theirs[d.round]
  if (beats(a, b)) playChime([659.25, 987.77])
  else if (!beats(b, a)) playUiClick()
  clearTimeout(rpsTimer)
  rpsTimer = setTimeout(() => {
    const cur = store.get().duo
    if (cur?.game !== 'rps') return
    const t = rpsTally(cur)
    const need = challenges.rps.winsNeeded
    if (t.me >= need || t.them >= need) {
      setDuo({ phase: 'done' })
      if (t.me >= need) playChime([523.25, 659.25, 783.99, 1046.5])
    } else setDuo({ round: cur.round + 1 })
  }, 2000)
}

// ------------------------------------------------------------------ Tebak Emoji
export const emojiPuzzle = (d) => challenges.emoji.puzzles[d.order[d.i]]

/** Tebakan benar? → poin & lanjut. false = salah (UI bergetar) */
export function emojiGuess(text) {
  const d = store.get().duo
  if (d?.game !== 'emoji' || d.phase !== 'play' || d.reveal) return false
  const ok = emojiPuzzle(d).a.some((ans) => norm(ans) === norm(text))
  if (!ok) return false
  if (!d.solo) sendGame({ g: 'emoji', a: 'solve', i: d.i })
  markSolve(me())
  return true
}

function markSolve(by) {
  const d = store.get().duo
  if (d.solved[by]) return
  // Yang menebak hampir bersamaan (sebelum kabar sampai) sama-sama dapat poin
  setDuo({ solved: { ...d.solved, [by]: true }, scores: { ...d.scores, [by]: (d.scores[by] ?? 0) + 1 }, reveal: true })
  playChime(by === me() ? [659.25, 830.61, 987.77] : [523.25, 440])
  scheduleNext(d.i)
}

export function emojiSkip() {
  const d = store.get().duo
  if (d?.game !== 'emoji' || d.phase !== 'play' || d.reveal) return
  if (!d.solo) sendGame({ g: 'emoji', a: 'skip', i: d.i })
  revealEmoji()
}
function revealEmoji() {
  const d = store.get().duo
  if (d.reveal) return
  setDuo({ reveal: true })
  scheduleNext(d.i)
}

let emojiTimer = 0
function scheduleNext(i) {
  clearTimeout(emojiTimer)
  emojiTimer = setTimeout(() => {
    const cur = store.get().duo
    if (cur?.game !== 'emoji' || cur.i !== i) return
    if (i + 1 >= cur.order.length) {
      setDuo({ phase: 'done' })
      playChime([523.25, 659.25, 783.99, 1046.5])
    } else setDuo({ i: i + 1, solved: {}, reveal: false })
  }, 2400)
}

// ------------------------------------------------------------------ Tangkap Hati
const CATCH_BEST = 'virtual-museum-catch-best'
export const catchBest = () => Number(localStorage.getItem(CATCH_BEST)) || 0

function goCatch(seed, solo) {
  store.set({ duo: { game: 'catch', phase: 'play', seed, startAt: performance.now() + 3000, my: 0, their: solo ? null : 0, myDone: false, theirDone: false, solo, run: (store.get().duo?.run ?? 0) + 1 } })
}

let lastScoreSent = 0
/** Dipanggil komponen permainan: skor berjalan, done = waktu habis */
export function catchScore(s, done) {
  const d = store.get().duo
  if (d?.game !== 'catch' || d.phase !== 'play') return
  if (d.my === s && d.myDone === done) return
  setDuo({ my: s, myDone: done })
  const now = performance.now()
  if (!d.solo && (done || now - lastScoreSent > 400)) {
    lastScoreSent = now
    sendGame({ g: 'catch', a: 'score', s, done })
  }
  if (done) catchMaybeDone()
}

function catchMaybeDone() {
  const d = store.get().duo
  if (!d.myDone || (!d.solo && !d.theirDone)) return
  if (d.solo && d.my > catchBest()) {
    try {
      localStorage.setItem(CATCH_BEST, String(d.my))
    } catch {
      /* abaikan */
    }
    setDuo({ newBest: true })
  }
  setDuo({ phase: 'done' })
  playChime([523.25, 659.25, 783.99, 1046.5])
}

// ------------------------------------------------------------------ Kartu Cerita
export function cardsNext() {
  const d = store.get().duo
  if (d?.game !== 'cards' || d.phase !== 'play') return
  const i = (d.i + 1) % d.order.length
  playUiClick()
  if (!d.solo) sendGame({ g: 'cards', a: 'show', i })
  setDuo({ i, by: me() })
}

/** Main lagi permainan yang sama (berdua: kirim undangan baru; sendiri: langsung mulai) */
export function replayDuo(game) {
  const d = store.get().duo
  if (d?.solo || !partnerOnline()) {
    store.set({ duo: null })
    if (SOLO_OK.includes(game)) start(game, true, true)
    return
  }
  inviteDuo(game)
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
    if (st.duo && !st.duo.solo) {
      store.set({ duo: null })
      toast('Permainan selesai', `${name} keluar dari permainan.`)
    }
    if (st.duoInvite) store.set({ duoInvite: null })
  } else if (d.g === 'sync') {
    const cur = st.duo
    if (cur?.game !== (d.game ?? 'sync') || !SYNC_GAMES.includes(cur.game) || !valid(d.i, 0, 50) || !valid(d.pick, 0, 9)) return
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
  } else if (d.g === 'rps') {
    const cur = st.duo
    if (cur?.game !== 'rps' || cur.phase !== 'play' || !valid(d.r, 0, 99) || !valid(d.pick, 0, 2) || d.r !== cur.round) return
    setDuo({ theirs: { ...cur.theirs, [d.r]: d.pick } })
    rpsMaybeReveal()
  } else if (d.g === 'emoji') {
    const cur = st.duo
    if (cur?.game !== 'emoji' || cur.solo) return
    if (d.a === 'deal' && cur.phase === 'deal') {
      const n = challenges.emoji.puzzles.length
      if (!Array.isArray(d.order) || !d.order.length || d.order.length > n || !d.order.every((v) => valid(v, 0, n - 1))) return
      store.set({ duo: { game: 'emoji', phase: 'play', order: d.order, i: 0, solved: {}, reveal: false, scores: { a: 0, b: 0 }, solo: false } })
    } else if (d.a === 'solve' && cur.phase === 'play' && d.i === cur.i) markSolve(from.person)
    else if (d.a === 'skip' && cur.phase === 'play' && d.i === cur.i) revealEmoji()
  } else if (d.g === 'catch') {
    const cur = st.duo
    if (cur?.game !== 'catch' || cur.solo) return
    if (d.a === 'go' && cur.phase === 'deal' && valid(d.seed, 0, 2 ** 31)) goCatch(d.seed, false)
    else if (d.a === 'score' && valid(d.s, -999, 99999)) {
      setDuo({ their: d.s, theirDone: !!d.done })
      if (d.done) catchMaybeDone()
    }
  } else if (d.g === 'memory' || d.g === 'cards') {
    const cur = st.duo
    if (cur?.game !== d.g || cur.solo) return
    if (d.a === 'deal' && cur.phase === 'deal') {
      const n = d.g === 'memory' ? memPhotos().length * 2 : challenges.cards.deck.length
      if (!Array.isArray(d.order) || d.order.length !== n || !d.order.every((v) => valid(v, 0, n))) return
      deal(d.g, d.order, d.first === 'a' || d.first === 'b' ? d.first : from.person, false)
    } else if (d.a === 'flip' && d.g === 'memory' && cur.phase === 'play' && cur.turn === from.person && valid(d.i, 0, 63)) {
      if (canFlip(cur, d.i)) applyFlip(d.i, from.person)
    } else if (d.a === 'show' && d.g === 'cards' && cur.phase === 'play' && valid(d.i, 0, cur.order.length - 1)) {
      setDuo({ i: d.i, by: from.person })
      playUiClick()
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
    if (store.get().duo && !store.get().duo.solo) {
      store.set({ duo: null })
      toast('Permainan selesai', `${partnerName()} keluar dari museum.`)
    }
    if (store.get().duoInvite) store.set({ duoInvite: null })
  }
  lastPeers = n
})
