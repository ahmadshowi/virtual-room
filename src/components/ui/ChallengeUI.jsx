import { useEffect, useMemo, useState } from 'react'
import { store, useStore } from '../../store'
import { challenges } from '../../data/challenges'
import { photos } from '../../data/photos'
import { taskList, allDone, collectedLetters } from '../../lib/progress'
import { completeQuiz, completePuzzle, completeTimeline } from '../../lib/challengeActions'
import { playUiClick } from '../../lib/audio'
import { IconClose } from './icons'

const closeGame = () => store.set({ activeGame: null })

/** Penanda progres di pojok kiri atas (di bawah nama ruangan) */
export function ProgressChip() {
  const progress = useStore((s) => s.progress)
  const tasks = taskList(progress)
  const done = tasks.filter((t) => t.done).length
  const unlocked = allDone(progress)
  return (
    <button
      className={`progress-chip ${unlocked ? 'is-done' : ''}`}
      onClick={() => {
        document.exitPointerLock?.()
        store.set({ progressOpen: true })
      }}
    >
      <span aria-hidden="true">{unlocked ? '🗝️' : '🔒'}</span>
      {unlocked ? (progress.chestOpened ? 'Peti sudah dibuka' : 'Peti terbuka!') : `Tantangan ${done}/${tasks.length}`}
    </button>
  )
}

/** Panel daftar tantangan */
export function ProgressPanel() {
  const open = useStore((s) => s.progressOpen)
  const progress = useStore((s) => s.progress)
  if (!open) return null
  const tasks = taskList(progress)
  const close = () => store.set({ progressOpen: false })
  return (
    <div className="modal" role="dialog" aria-modal="true" aria-labelledby="tasks-title" onMouseDown={(e) => e.target === e.currentTarget && close()}>
      <div className="game-card game-card--narrow">
        <button className="game-card__close icon-btn" onClick={close} aria-label="Tutup">
          <IconClose />
        </button>
        <p className="game-card__eyebrow mono">Peti harta karun</p>
        <h2 id="tasks-title" className="game-card__title">
          {allDone(progress) ? 'Petinya sudah bisa dibuka!' : 'Selesaikan untuk membuka peti'}
        </h2>
        <ul className="tasks">
          {tasks.map((t) => (
            <li key={t.id} className={t.done ? 'is-done' : ''}>
              <span className="tasks__check" aria-hidden="true">
                {t.done ? '✓' : ''}
              </span>
              <span>
                <b>
                  {t.title}
                  {t.detail && <span className="tasks__detail mono"> {t.detail}</span>}
                </b>
                <small>{t.done ? 'Selesai' : t.hint}</small>
              </span>
            </li>
          ))}
        </ul>
        <LetterSlots progress={progress} />
        <p className="game-card__note">{allDone(progress) ? 'Datangi peti di tengah "Ruang Tengah", lalu susun kata rahasianya.' : challenges.chest.lockedHint}</p>
      </div>
    </div>
  )
}

/** Huruf-huruf dari amplop yang sudah ditemukan (sisanya kosong) */
function LetterSlots({ progress }) {
  const letters = collectedLetters(progress)
  const total = challenges.envelopes.items.filter((e) => e.letter).length
  if (!total) return null
  return (
    <div className="letter-slots" aria-label={`Huruf terkumpul: ${letters.join(' ') || 'belum ada'}`}>
      <span className="letter-slots__label mono">huruf terkumpul</span>
      <span className="letter-slots__row">
        {Array.from({ length: total }, (_, k) => (
          <span key={k} className={`letter-slots__cell ${letters[k] ? 'is-filled' : ''}`}>
            {letters[k] ?? ''}
          </span>
        ))}
      </span>
    </div>
  )
}

/** Notifikasi singkat (amplop ditemukan, peti terbuka, …) */
export function Toast() {
  const toast = useStore((s) => s.toast)
  const [shown, setShown] = useState(null)
  useEffect(() => {
    if (!toast) return
    setShown(toast)
    const id = setTimeout(() => setShown(null), 4200)
    return () => clearTimeout(id)
  }, [toast])
  if (!shown) return null
  return (
    <div className="toast" key={shown.n} role="status">
      <p className="toast__title">{shown.title}</p>
      {shown.body && <p className="toast__body">{shown.body}</p>}
    </div>
  )
}

// ------------------------------------------------------------------ kuis
export function QuizGame() {
  const active = useStore((s) => s.activeGame === 'quiz')
  const [i, setI] = useState(0)
  const [picked, setPicked] = useState(null)
  const [finished, setFinished] = useState(false)
  useEffect(() => {
    if (active) {
      setI(0)
      setPicked(null)
      setFinished(false)
    }
  }, [active])
  if (!active) return null

  const qs = challenges.quiz.questions
  const q = qs[i]
  const correct = picked !== null && picked === q.answer
  const choose = (k) => {
    if (correct) return
    playUiClick()
    setPicked(k)
    if (k === q.answer) {
      setTimeout(() => {
        if (i + 1 < qs.length) {
          setI(i + 1)
          setPicked(null)
        } else {
          setFinished(true)
          completeQuiz()
        }
      }, 900)
    }
  }

  return (
    <div className="modal" role="dialog" aria-modal="true" aria-labelledby="quiz-title">
      <div className="game-card game-card--narrow">
        <button className="game-card__close icon-btn" onClick={closeGame} aria-label="Tutup">
          <IconClose />
        </button>
        <p className="game-card__eyebrow mono">
          {challenges.quiz.title} · {finished ? qs.length : i + 1}/{qs.length}
        </p>
        {finished ? (
          <>
            <h2 id="quiz-title" className="game-card__title">
              Benar semua! 🎉
            </h2>
            <p className="game-card__note">Ternyata kamu kenal banget. Satu permata di peti sudah menyala.</p>
            <button className="btn btn--primary" onClick={closeGame}>
              Lanjut menjelajah
            </button>
          </>
        ) : (
          <>
            <h2 id="quiz-title" className="game-card__title">
              {q.q}
            </h2>
            <div className="quiz__options">
              {q.options.map((o, k) => (
                <button
                  key={k}
                  className={`quiz__option ${picked === k ? (k === q.answer ? 'is-right' : 'is-wrong') : ''}`}
                  onClick={() => choose(k)}
                >
                  {o}
                </button>
              ))}
            </div>
            <p className="game-card__note" aria-live="polite">
              {picked === null ? 'Pilih satu jawaban.' : correct ? 'Betul!' : 'Hmm, bukan itu. Coba lagi ya.'}
            </p>
          </>
        )}
      </div>
    </div>
  )
}

// ------------------------------------------------------------------ puzzle tukar keping
function shuffled(n) {
  const a = [...Array(n).keys()]
  do {
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1))
      ;[a[i], a[j]] = [a[j], a[i]]
    }
  } while (a.every((v, i) => v === i))
  return a
}

export function PuzzleGame() {
  const active = useStore((s) => s.activeGame === 'puzzle')
  const grid = challenges.puzzle.grid
  const photo = useMemo(() => photos.find((p) => p.id === challenges.puzzle.photoId) ?? photos[0], [])
  const [order, setOrder] = useState(() => shuffled(grid * grid))
  const [sel, setSel] = useState(null)
  const [solved, setSolved] = useState(false)
  const [moves, setMoves] = useState(0)
  useEffect(() => {
    if (active) {
      setOrder(shuffled(grid * grid))
      setSel(null)
      setSolved(false)
      setMoves(0)
    }
  }, [active, grid])
  if (!active) return null

  const tap = (i) => {
    if (solved) return
    playUiClick()
    if (sel === null) return setSel(i)
    if (sel === i) return setSel(null)
    const next = [...order]
    ;[next[sel], next[i]] = [next[i], next[sel]]
    setOrder(next)
    setSel(null)
    setMoves((m) => m + 1)
    if (next.every((v, k) => v === k)) {
      setSolved(true)
      completePuzzle()
    }
  }
  const ratio = photo.size[0] / photo.size[1]

  return (
    <div className="modal" role="dialog" aria-modal="true" aria-labelledby="puzzle-title">
      <div className="game-card">
        <button className="game-card__close icon-btn" onClick={closeGame} aria-label="Tutup">
          <IconClose />
        </button>
        <p className="game-card__eyebrow mono">
          {challenges.puzzle.title} · {moves} langkah
        </p>
        <h2 id="puzzle-title" className="game-card__title">
          {solved ? 'Tersusun! 🧩' : 'Ketuk dua keping untuk menukarnya'}
        </h2>
        <div
          className={`puzzle ${solved ? 'is-solved' : ''}`}
          style={{ '--grid': grid, '--ratio': ratio, width: `min(100%, max(240px, calc((100vh - 290px) * ${ratio})))` }}
        >
          {order.map((src, i) => (
            <button
              key={i}
              className={`puzzle__tile ${sel === i ? 'is-selected' : ''}`}
              style={{
                backgroundImage: `url("${photo.src}")`,
                backgroundPosition: `${((src % grid) / (grid - 1)) * 100}% ${(Math.floor(src / grid) / (grid - 1)) * 100}%`,
              }}
              onClick={() => tap(i)}
              aria-label={`Keping ${i + 1}`}
            />
          ))}
        </div>
        {solved && (
          <button className="btn btn--primary" onClick={closeGame}>
            Lanjut menjelajah
          </button>
        )}
      </div>
    </div>
  )
}

// ------------------------------------------------------------------ garis waktu
function shuffledIdx(n) {
  const a = [...Array(n).keys()]
  do {
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1))
      ;[a[i], a[j]] = [a[j], a[i]]
    }
  } while (n > 1 && a.every((v, i) => v === i))
  return a
}

export function TimelineGame() {
  const active = useStore((s) => s.activeGame === 'timeline')
  const items = challenges.timeline.items
  const [deck, setDeck] = useState(() => shuffledIdx(items.length))
  const [placed, setPlaced] = useState([]) // indeks item yang sudah di garis waktu, urut
  const [wrong, setWrong] = useState(null)
  const solved = placed.length === items.length
  useEffect(() => {
    if (active) {
      setDeck(shuffledIdx(items.length))
      setPlaced([])
      setWrong(null)
    }
  }, [active, items.length])
  if (!active) return null

  const tap = (k) => {
    if (solved || placed.includes(k)) return
    playUiClick()
    if (k === placed.length) {
      const next = [...placed, k]
      setPlaced(next)
      setWrong(null)
      if (next.length === items.length) completeTimeline()
    } else {
      setWrong(k)
      setTimeout(() => setWrong((w) => (w === k ? null : w)), 700)
    }
  }
  const photoOf = (k) => photos.find((p) => p.id === items[k].photoId) ?? photos[0]
  const last = placed.length ? items[placed[placed.length - 1]] : null

  return (
    <div className="modal" role="dialog" aria-modal="true" aria-labelledby="timeline-title">
      <div className="game-card">
        <button className="game-card__close icon-btn" onClick={closeGame} aria-label="Tutup">
          <IconClose />
        </button>
        <p className="game-card__eyebrow mono">
          {challenges.timeline.title} · {placed.length}/{items.length}
        </p>
        <h2 id="timeline-title" className="game-card__title">
          {solved ? 'Begitulah ceritanya.' : placed.length ? 'Lalu?' : 'Yang mana duluan?'}
        </h2>
        <ol className="timeline" aria-label="Garis waktu">
          {items.map((_, k) => {
            const it = placed[k]
            return (
              <li key={k} className={`timeline__slot ${it !== undefined ? 'is-filled' : ''}`}>
                {it !== undefined && <img src={photoOf(it).thumb || photoOf(it).src} alt={photoOf(it).title} />}
                <span className="timeline__n mono">{k + 1}</span>
              </li>
            )
          })}
        </ol>
        <p className="timeline__caption" key={placed.length} aria-live="polite">
          {last ? last.caption || photoOf(placed[placed.length - 1]).title : 'Ketuk foto sesuai urutan kejadiannya, dari yang paling lama.'}
        </p>
        {!solved ? (
          <div className="timeline__deck">
            {deck.map((k) => (
              <button
                key={k}
                className={`timeline__card ${placed.includes(k) ? 'is-used' : ''} ${wrong === k ? 'is-wrong' : ''}`}
                onClick={() => tap(k)}
                disabled={placed.includes(k)}
                aria-label={photoOf(k).title}
              >
                <img src={photoOf(k).thumb || photoOf(k).src} alt="" />
              </button>
            ))}
          </div>
        ) : (
          <button className="btn btn--primary" onClick={closeGame}>
            Lanjut menjelajah
          </button>
        )}
        {wrong !== null && <p className="game-card__note">Hmm, kayaknya itu belakangan deh.</p>}
      </div>
    </div>
  )
}

export { default as ChestReveal } from './ChestReveal'

/** Prompt interaksi untuk objek tantangan terdekat */
export function useThingPrompt() {
  const id = useStore((s) => s.nearbyThing)
  const progress = useStore((s) => s.progress)
  const music = useStore((s) => s.settings.music && s.settings.sound)
  const partner = useStore((s) => s.netStatus === 'online' && s.peers.length > 0)
  return useMemo(() => {
    if (!id) return null
    if (id.startsWith('amplop')) return { action: 'Ambil', title: 'Ada amplop kecil di sini' }
    if (id === 'quiz') return { action: progress.quiz ? 'Main lagi' : 'Mainkan', title: challenges.quiz.title }
    if (id === 'puzzle') return { action: progress.puzzle ? 'Main lagi' : 'Mainkan', title: challenges.puzzle.title }
    if (id === 'timeline') return { action: progress.timeline ? 'Main lagi' : 'Mainkan', title: 'Garis waktu' }
    if (id === 'gramophone') return { action: music ? 'Jeda' : 'Putar', title: 'Gramofon' }
    if (id === 'tree') return { action: 'Baca', title: 'Pohon harapan' }
    if (id === 'table') return { action: 'Lihat', title: 'Meja kenangan' }
    if (id === 'sync') return { action: 'Ajak main', title: challenges.sync.title }
    if (id === 'easel') return { action: 'Ajak main', title: challenges.draw.title }
    if (id === 'who') return { action: 'Ajak main', title: challenges.who.title }
    if (id === 'memory') return { action: partner ? 'Ajak main' : 'Main', title: challenges.memory.title }
    if (id === 'fountain') return { action: 'Lempar koin', title: 'Air mancur harapan' }
    if (id === 'rps') return { action: 'Ajak suit', title: challenges.rps.title }
    if (id === 'emoji') return { action: partner ? 'Ajak adu cepat' : 'Main', title: challenges.emoji.title }
    if (id === 'catch') return { action: partner ? 'Ajak tanding' : 'Main', title: challenges.catch.title }
    if (id === 'cards') return { action: partner ? 'Ajak main' : 'Ambil kartu', title: challenges.cards.title }
    if (id === 'chest') return allDone(progress) ? { action: progress.chestOpened ? 'Buka lagi' : 'Buka', title: 'Peti harta karun' } : { action: 'Terkunci', title: 'Lihat tantangan' }
    return null
  }, [id, progress, music, partner])
}
