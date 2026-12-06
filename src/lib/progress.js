import { challenges } from '../data/challenges'

/**
 * Progres tantangan, disimpan di localStorage:
 *   { envelopes: [id…], quiz: bool, puzzle: bool, timeline: bool, chestOpened: bool }
 */
const KEY = 'virtual-museum-progress-v1'
const EMPTY = { envelopes: [], quiz: false, puzzle: false, timeline: false, chestOpened: false }

export function loadProgress() {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) return { ...EMPTY, ...JSON.parse(raw) }
  } catch {
    /* localStorage tidak tersedia */
  }
  return { ...EMPTY }
}

export function saveProgress(p) {
  try {
    localStorage.setItem(KEY, JSON.stringify(p))
  } catch {
    /* abaikan */
  }
}

export const emptyProgress = () => ({ ...EMPTY, envelopes: [] })

export const envelopeCount = () => challenges.envelopes.items.length
export const envelopesDone = (p) => p.envelopes.length >= envelopeCount()

/** Daftar tantangan beserta status selesai — dipakai panel progres & gembok peti */
export function taskList(p) {
  return [
    { id: 'envelopes', title: challenges.envelopes.title, hint: challenges.envelopes.hint, done: envelopesDone(p), detail: `${p.envelopes.length}/${envelopeCount()}` },
    { id: 'quiz', title: challenges.quiz.title, hint: challenges.quiz.hint, done: p.quiz },
    { id: 'puzzle', title: challenges.puzzle.title, hint: challenges.puzzle.hint, done: p.puzzle },
    { id: 'timeline', title: challenges.timeline.title, hint: challenges.timeline.hint, done: p.timeline },
  ]
}

/** Huruf amplop yang sudah ditemukan, urut sesuai waktu ditemukan */
export const collectedLetters = (p) =>
  p.envelopes.map((id) => challenges.envelopes.items.find((e) => e.id === id)?.letter).filter(Boolean)

export const allDone = (p) => taskList(p).every((t) => t.done)
