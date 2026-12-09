import { store, updateSettings } from '../store'
import { challenges } from '../data/challenges'
import { gameProps, extraProps, coopProps, gardenProps } from '../data/museumLayout'
import { extras } from '../data/extras'
import { exhibition } from '../data/exhibition'
import { saveProgress, allDone, envelopesDone, emptyProgress } from './progress'
import { playUiClick, playChime } from './audio'
import { sendProgress, setProgressHandler } from './net'

/**
 * Objek interaktif tantangan (dicek jaraknya oleh Player tiap 0.12 detik).
 * reach = jarak maksimum dari pusat objek (meter).
 */
export const interactables = [
  ...challenges.envelopes.items.map((e) => ({ id: e.id, kind: 'envelope', x: e.position[0], z: e.position[2], reach: 1.3 })),
  { id: 'quiz', kind: 'quiz', x: gameProps.quiz.x, z: gameProps.quiz.z, reach: 1.9 },
  { id: 'puzzle', kind: 'puzzle', x: gameProps.puzzle.x, z: gameProps.puzzle.z, reach: 2.0 },
  { id: 'timeline', kind: 'timeline', x: gameProps.timeline.x, z: gameProps.timeline.z, reach: 1.9 },
  { id: 'chest', kind: 'chest', x: gameProps.chest.x, z: gameProps.chest.z, reach: 1.9 },
  { id: 'gramophone', kind: 'gramophone', x: extraProps.gramophone.x, z: extraProps.gramophone.z, reach: 1.5 },
  { id: 'tree', kind: 'tree', x: extraProps.tree.x, z: extraProps.tree.z, reach: 1.9 },
  { id: 'table', kind: 'table', x: extraProps.table.x, z: extraProps.table.z, reach: 1.7 },
  { id: 'sync', kind: 'sync', x: coopProps.syncBooth.x, z: coopProps.syncBooth.z, reach: 2.0 },
  { id: 'easel', kind: 'draw', x: coopProps.easel.x, z: coopProps.easel.z, reach: 1.9 },
  { id: 'memory', kind: 'memory', x: coopProps.memoryTable.x, z: coopProps.memoryTable.z, reach: 1.8 },
  { id: 'cards', kind: 'cards', x: coopProps.cardsNook.x, z: coopProps.cardsNook.z, reach: 2.0 },
  { id: 'who', kind: 'who', x: coopProps.whoPodium.x, z: coopProps.whoPodium.z, reach: 1.8 },
  { id: 'catch', kind: 'catch', x: coopProps.arcade.x, z: coopProps.arcade.z, reach: 1.7 },
  { id: 'rps', kind: 'rps', x: coopProps.rpsTable.x, z: coopProps.rpsTable.z, reach: 1.8 },
  { id: 'emoji', kind: 'emoji', x: coopProps.emojiBoard.x, z: coopProps.emojiBoard.z, reach: 1.9 },
  { id: 'fountain', kind: 'fountain', x: gardenProps.fountain.x, z: gardenProps.fountain.z, reach: 2.9 },
]
export const interactableById = Object.fromEntries(interactables.map((i) => [i.id, i]))

/** Apakah objek masih bisa dipakai (amplop yang sudah diambil tidak) */
export function isAvailable(item, progress) {
  if (item.kind === 'envelope') return !progress.envelopes.includes(item.id)
  return true
}

export function toast(title, body) {
  const n = (store.get().toast?.n ?? 0) + 1
  store.set({ toast: { title, body, n } })
}

function commit(before, progress) {
  store.set({ progress })
  saveProgress(progress)
  if (!allDone(before) && allDone(progress)) {
    const duo = store.get().peers.length > 0
    setTimeout(
      () =>
        toast(
          'Petinya menunggu',
          duo ? 'Semua tantangan selesai. Datangi peti berdua: masing-masing berdiri di satu tumpuan.' : 'Semua tantangan selesai. Datangi peti di tengah aula, dan bawa kata rahasianya.',
        ),
      1800,
    )
  }
  return progress
}

function setProgress(patch) {
  const progress = commit(store.get().progress, { ...store.get().progress, ...patch })
  sendProgress(progress)
  return progress
}

/** Progres gabungan dari server (pasangan menyelesaikan sesuatu) */
setProgressHandler((p, reset) => {
  const before = store.get().progress
  const next = reset
    ? { ...emptyProgress(), ...p }
    : {
        ...before,
        envelopes: [...before.envelopes, ...(p.envelopes ?? []).filter((e) => !before.envelopes.includes(e))],
        quiz: before.quiz || !!p.quiz,
        puzzle: before.puzzle || !!p.puzzle,
        timeline: before.timeline || !!p.timeline,
        chestOpened: before.chestOpened || !!p.chestOpened,
      }
  if (JSON.stringify(next) === JSON.stringify(before)) return
  // Kabari bila pasangan yang menyelesaikan
  const partner = store.get().peers[0]?.name ?? 'Pasanganmu'
  const gotEnv = next.envelopes.length - before.envelopes.length
  if (!reset) {
    if (gotEnv > 0) toast(`${partner} menemukan amplop`, `Huruf baru: ${next.envelopes.slice(-gotEnv).map((id) => challenges.envelopes.items.find((e) => e.id === id)?.letter).join(' ')}`)
    else if (next.quiz && !before.quiz) toast(`${partner} menyelesaikan kuis`, 'Satu permata di peti menyala.')
    else if (next.puzzle && !before.puzzle) toast(`${partner} menyusun puzzle`, 'Satu permata di peti menyala.')
    else if (next.timeline && !before.timeline) toast(`${partner} mengurutkan garis waktu`, 'Satu permata di peti menyala.')
  }
  commit(before, next)
})

/** lib/duo.js mendaftarkan cara memulai permainan berdua (hindari impor melingkar) */
let duoHandler = null
export function setDuoHandler(fn) {
  duoHandler = fn
}

let wishIndex = 0
let fortuneIndex = Math.floor(Math.random() * 8)
let lastTablePhoto = null

/** Aksi saat pemain menekan E / mengetuk tombol di dekat objek */
export function interact(id) {
  const item = interactableById[id]
  if (!item) return
  const { progress } = store.get()
  if (item.kind === 'envelope') {
    if (progress.envelopes.includes(id)) return
    playUiClick()
    const next = setProgress({ envelopes: [...progress.envelopes, id] })
    const env = challenges.envelopes.items.find((e) => e.id === id)
    const n = next.envelopes.length
    const total = challenges.envelopes.items.length
    const letter = env?.letter ? `\n\nHuruf di balik amplop: ${env.letter}` : ''
    toast(`Amplop ${n}/${total}`, `${env?.note ?? ''}${letter}${envelopesDone(next) ? '\nSemua huruf sudah terkumpul.' : ''}`)
  } else if (item.kind === 'quiz' || item.kind === 'puzzle' || item.kind === 'timeline') {
    document.exitPointerLock?.()
    store.set({ activeGame: item.kind })
  } else if (item.kind === 'gramophone') {
    const { settings } = store.get()
    const music = !settings.music
    updateSettings({ music })
    const m = exhibition.music
    if (!settings.sound) toast('Gramofon', 'Suara sedang mati — nyalakan lewat tombol speaker di kanan atas.')
    else toast(music ? 'Sedang diputar' : 'Musik dijeda', music ? `♪ ${m?.title ?? ''}${m?.artist ? ` — ${m.artist}` : ''}` : 'Tekan lagi untuk memutar.')
  } else if (item.kind === 'fountain') {
    store.set({ fountainToss: Date.now() })
    const f = extras.fortunes
    const text = f[fortuneIndex++ % f.length]
    setTimeout(() => {
      playChime([783.99, 1174.66])
      toast('Koin harapan', text)
    }, 900)
  } else if (item.kind === 'tree') {
    const wish = extras.wishes[wishIndex++ % extras.wishes.length]
    toast('Pohon harapan', wish)
  } else if (item.kind === 'table') {
    const ids = extras.memoryTable.photoIds
    let id = ids[Math.floor(Math.random() * ids.length)]
    if (id === lastTablePhoto && ids.length > 1) id = ids[(ids.indexOf(id) + 1) % ids.length]
    lastTablePhoto = id
    document.exitPointerLock?.()
    store.set({ openPhotoId: id })
  } else if (['sync', 'draw', 'memory', 'cards', 'who', 'catch', 'rps', 'emoji'].includes(item.kind)) {
    duoHandler?.(item.kind)
  } else if (item.kind === 'chest') {
    document.exitPointerLock?.()
    const duo = store.get().netStatus === 'online' && store.get().peers.length > 0
    if (allDone(progress) && duo && !progress.chestOpened) {
      const [a, b] = exhibition.people
      toast('Peti dua kunci', `Peti ini dibuka berdua: ${a.name} dan ${b.name} masing-masing berdiri di tumpuan bernama di kiri dan kanan peti.`)
    } else if (allDone(progress)) store.set({ activeGame: 'chest' })
    else store.set({ progressOpen: true })
  }
}

export const completeQuiz = () => setProgress({ quiz: true })
export const completePuzzle = () => setProgress({ puzzle: true })
export const completeTimeline = () => setProgress({ timeline: true })
export const markChestOpened = () => setProgress({ chestOpened: true })

export function resetProgress() {
  const progress = emptyProgress()
  store.set({ progress })
  saveProgress(progress)
  sendProgress(progress, true)
}
