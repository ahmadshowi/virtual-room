import { store, updateSettings } from '../store'
import { challenges } from '../data/challenges'
import { gameProps, extraProps } from '../data/museumLayout'
import { extras } from '../data/extras'
import { exhibition } from '../data/exhibition'
import { saveProgress, allDone, envelopesDone, emptyProgress } from './progress'
import { playUiClick } from './audio'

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

function setProgress(patch) {
  const before = store.get().progress
  const progress = { ...before, ...patch }
  store.set({ progress })
  saveProgress(progress)
  if (!allDone(before) && allDone(progress)) {
    setTimeout(() => toast('Petinya menunggu', 'Semua tantangan selesai. Datangi peti di tengah aula, dan bawa kata rahasianya.'), 1800)
  }
  return progress
}

let wishIndex = 0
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
  } else if (item.kind === 'chest') {
    document.exitPointerLock?.()
    if (allDone(progress)) store.set({ activeGame: 'chest' })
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
}
