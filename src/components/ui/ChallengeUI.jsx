import { useEffect, useMemo, useState } from 'react'
import { store, useStore } from '../../store'
import { challenges } from '../../data/challenges'
import { photos } from '../../data/photos'
import { exhibition } from '../../data/exhibition'
import { taskList, allDone } from '../../lib/progress'
import { completeQuiz, completePuzzle, markChestOpened } from '../../lib/challengeActions'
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
        <p className="game-card__note">{allDone(progress) ? 'Datangi peti di tengah "Ruang Tengah" lalu buka.' : challenges.chest.lockedHint}</p>
      </div>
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

// ------------------------------------------------------------------ peti: ucapan + surat balasan
export function ChestReveal() {
  const active = useStore((s) => s.activeGame === 'chest')
  const [stage, setStage] = useState('opening') // opening → message → reply
  const [reply, setReply] = useState('')
  const confetti = useMemo(
    () =>
      Array.from({ length: 70 }, (_, i) => ({
        left: Math.random() * 100,
        delay: Math.random() * 1.8,
        dur: 2.8 + Math.random() * 2.2,
        hue: ['#e8b04b', '#e26d6d', '#f3e3c3', '#9fd0a8', '#e89bc1'][i % 5],
        rot: Math.random() * 360,
      })),
    [],
  )
  useEffect(() => {
    if (!active) return
    setStage('opening')
    const id = setTimeout(() => setStage('message'), 1500)
    return () => clearTimeout(id)
  }, [active])
  if (!active) return null

  const close = () => {
    markChestOpened()
    closeGame()
  }
  const c = challenges.chest

  return (
    <div className={`chest ${stage !== 'opening' ? 'is-revealed' : ''}`} role="dialog" aria-modal="true" aria-labelledby="chest-title">
      {stage !== 'opening' && (
        <div className="confetti" aria-hidden="true">
          {confetti.map((p, i) => (
            <i key={i} style={{ left: `${p.left}%`, animationDelay: `${p.delay}s`, animationDuration: `${p.dur}s`, background: p.hue, rotate: `${p.rot}deg` }} />
          ))}
        </div>
      )}
      {stage === 'message' && (
        <div className="letter">
          <p className="letter__eyebrow mono">untuk kamu</p>
          <h2 id="chest-title" className="letter__title">
            {c.title}
          </h2>
          {c.message.map((line, i) => (
            <p key={i} className="letter__line" style={{ animationDelay: `${0.4 + i * 0.6}s` }}>
              {line}
            </p>
          ))}
          <p className="letter__from" style={{ animationDelay: `${0.4 + c.message.length * 0.6}s` }}>
            — {c.from}
          </p>
          <div className="letter__actions">
            <button className="btn btn--primary" onClick={() => setStage('reply')}>
              Tulis balasan
            </button>
            <button className="btn btn--ghost" onClick={close}>
              Tutup
            </button>
          </div>
        </div>
      )}
      {stage === 'reply' && (
        <div className="letter">
          <p className="letter__eyebrow mono">surat balasan</p>
          <h2 id="chest-title" className="letter__title letter__title--small">
            Tulis pesan untuk {c.from}
          </h2>
          <textarea className="letter__input" value={reply} onChange={(e) => setReply(e.target.value)} placeholder="Tulis di sini…" rows={6} maxLength={600} autoFocus />
          <div className="letter__actions">
            <button className="btn btn--primary" disabled={!reply.trim()} onClick={() => downloadLetter(reply, c.from)}>
              Simpan sebagai kartu
            </button>
            <button className="btn btn--ghost" onClick={() => setStage('message')}>
              Kembali
            </button>
            <button className="btn btn--ghost" onClick={close}>
              Tutup
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

/** Gambar surat balasan ke kanvas lalu unduh sebagai JPG */
function downloadLetter(text, to) {
  const W = 1080
  const H = 1350
  const c = document.createElement('canvas')
  c.width = W
  c.height = H
  const ctx = c.getContext('2d')
  ctx.fillStyle = '#f6f2ea'
  ctx.fillRect(0, 0, W, H)
  ctx.strokeStyle = '#d2b27a'
  ctx.lineWidth = 4
  ctx.strokeRect(50, 50, W - 100, H - 100)
  ctx.fillStyle = '#1e1b17'
  ctx.textAlign = 'center'
  ctx.font = '600 72px "Cormorant Garamond", serif'
  ctx.fillText(`Untuk ${to}`, W / 2, 210)
  ctx.font = 'italic 500 44px "Cormorant Garamond", serif'
  ctx.textAlign = 'left'
  // Bungkus teks per kata
  const lines = []
  for (const para of text.split('\n')) {
    let line = ''
    for (const word of para.split(' ')) {
      const test = line ? `${line} ${word}` : word
      if (ctx.measureText(test).width > W - 260 && line) {
        lines.push(line)
        line = word
      } else line = test
    }
    lines.push(line)
  }
  lines.slice(0, 18).forEach((l, i) => ctx.fillText(l, 130, 330 + i * 60))
  ctx.textAlign = 'center'
  ctx.fillStyle = '#5d564d'
  ctx.font = '400 26px "DM Mono", monospace'
  ctx.fillText(`${exhibition.title.toUpperCase()} · ${new Date().toLocaleDateString('id-ID')}`, W / 2, H - 110)
  const a = document.createElement('a')
  a.href = c.toDataURL('image/jpeg', 0.92)
  a.download = 'surat-balasan.jpg'
  a.click()
}

/** Prompt interaksi untuk objek tantangan terdekat */
export function useThingPrompt() {
  const id = useStore((s) => s.nearbyThing)
  const progress = useStore((s) => s.progress)
  const music = useStore((s) => s.settings.music && s.settings.sound)
  return useMemo(() => {
    if (!id) return null
    if (id.startsWith('amplop')) return { action: 'Ambil', title: 'Ada amplop kecil di sini' }
    if (id === 'quiz') return { action: progress.quiz ? 'Main lagi' : 'Mainkan', title: challenges.quiz.title }
    if (id === 'puzzle') return { action: progress.puzzle ? 'Main lagi' : 'Mainkan', title: challenges.puzzle.title }
    if (id === 'gramophone') return { action: music ? 'Jeda' : 'Putar', title: 'Gramofon' }
    if (id === 'tree') return { action: 'Baca', title: 'Pohon harapan' }
    if (id === 'table') return { action: 'Lihat', title: 'Meja kenangan' }
    if (id === 'chest') return allDone(progress) ? { action: 'Buka', title: 'Peti harta karun' } : { action: 'Terkunci', title: 'Lihat tantangan' }
    return null
  }, [id, progress, music])
}
