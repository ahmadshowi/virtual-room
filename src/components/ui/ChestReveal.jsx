import { useEffect, useMemo, useRef, useState } from 'react'
import { store, useStore } from '../../store'
import { challenges } from '../../data/challenges'
import { photos } from '../../data/photos'
import { exhibition } from '../../data/exhibition'
import { collectedLetters } from '../../lib/progress'
import { markChestOpened } from '../../lib/challengeActions'
import { playUiClick } from '../../lib/audio'
import { sendGame } from '../../lib/net'
import { IconClose } from './icons'

/**
 * Peti harta karun: gembok kata rahasia → tutup terbuka → montase foto →
 * hitungan hari bersama → surat (dengan kata rahasia di penutup) → surat balasan.
 *
 * Tahap aktif disimpan di store.chestStage supaya peti 3D tahu kapan tutupnya boleh terbuka.
 */
const STAGES = ['lock', 'opening', 'montage', 'count', 'message', 'reply']
const setStage = (chestStage) => store.set({ chestStage })
const toCount = () => setStage('count')
const toMessage = () => setStage('message')

const word = () => (challenges.chest.secretWord ?? '').toUpperCase().replace(/\s+/g, '')

function daysTogether() {
  const since = new Date(`${exhibition.since}T00:00:00`)
  return Math.max(0, Math.floor((Date.now() - since.getTime()) / 86400000))
}

export default function ChestReveal() {
  const active = useStore((s) => s.activeGame === 'chest')
  const stage = useStore((s) => s.chestStage)

  // Mulai dari gembok (pertama kali) atau langsung buka (sudah pernah dibuka / tanpa kata rahasia)
  useEffect(() => {
    if (!active) {
      setStage(null)
      return
    }
    const { progress } = store.get()
    setStage(progress.chestOpened || !word() ? 'opening' : 'lock')
  }, [active])

  // Tutup terbuka dulu, lalu montase
  useEffect(() => {
    if (stage !== 'opening') return
    const id = setTimeout(() => setStage(challenges.chest.montage?.length ? 'montage' : 'count'), 1700)
    return () => clearTimeout(id)
  }, [stage])

  if (!active || !STAGES.includes(stage)) return null

  const close = () => {
    if (stage !== 'lock') markChestOpened()
    store.set({ activeGame: null })
  }

  return (
    <div className={`chest chest--${stage}`} role="dialog" aria-modal="true" aria-label="Peti harta karun">
      {stage !== 'lock' && stage !== 'opening' && <GoldDust />}
      {stage === 'lock' && <WordLock onClose={close} />}
      {stage === 'montage' && <Montage onDone={toCount} />}
      {stage === 'count' && <DayCount onDone={toMessage} />}
      {stage === 'message' && <Letter onReply={() => setStage('reply')} onClose={close} />}
      {stage === 'reply' && <Reply onBack={() => setStage('message')} onClose={close} />}
    </div>
  )
}

// ------------------------------------------------------------------ debu emas (pengganti konfeti)
function GoldDust() {
  const dots = useMemo(
    () =>
      Array.from({ length: 46 }, () => ({
        left: Math.random() * 100,
        size: 2 + Math.random() * 4,
        delay: -Math.random() * 14,
        dur: 9 + Math.random() * 9,
        drift: (Math.random() - 0.5) * 80,
        op: 0.35 + Math.random() * 0.55,
      })),
    [],
  )
  return (
    <div className="gold-dust" aria-hidden="true">
      {dots.map((d, i) => (
        <i
          key={i}
          style={{
            left: `${d.left}%`,
            width: d.size,
            height: d.size,
            animationDelay: `${d.delay}s`,
            animationDuration: `${d.dur}s`,
            '--drift': `${d.drift}px`,
            '--op': d.op,
          }}
        />
      ))}
    </div>
  )
}

// ------------------------------------------------------------------ gembok kata rahasia
/** Acak huruf secara tetap; jangan sampai urutannya sudah benar */
function shuffleLetters(letters) {
  const idx = letters.map((_, i) => i)
  for (let i = idx.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[idx[i], idx[j]] = [idx[j], idx[i]]
  }
  if (idx.length > 1 && idx.map((i) => letters[i]).join('') === word()) idx.push(idx.shift())
  return idx.map((i) => ({ id: i, ch: letters[i] }))
}

function WordLock({ onClose }) {
  const progress = useStore((s) => s.progress)
  const target = word()
  const tiles = useMemo(() => shuffleLetters(collectedLetters(progress)), [progress])
  const [picked, setPicked] = useState([]) // id keping
  const [state, setState] = useState('idle') // idle | wrong | right
  const pickedRef = useRef(picked)
  pickedRef.current = picked

  const check = (next) => {
    if (next.length < target.length) return
    const guess = next.map((id) => tiles.find((t) => t.id === id).ch).join('')
    if (guess === target) {
      setState('right')
      sendGame({ g: 'chest', a: 'unlock' }) // pasangan yang ada di depan peti ikut terbuka
      setTimeout(() => setStage('opening'), 1100)
    } else {
      setState('wrong')
      setTimeout(() => {
        setState('idle')
        setPicked([])
      }, 750)
    }
  }
  const pick = (id) => {
    if (state !== 'idle' || picked.includes(id)) return
    playUiClick()
    const next = [...picked, id]
    setPicked(next)
    check(next)
  }
  const unpick = (k) => {
    if (state !== 'idle') return
    setPicked(picked.slice(0, k))
  }

  // Keyboard: ketik huruf, Backspace untuk menghapus
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Backspace') {
        setPicked((p) => p.slice(0, -1))
        return
      }
      if (e.key.length !== 1) return
      const ch = e.key.toUpperCase()
      const free = tiles.find((t) => t.ch === ch && !pickedRef.current.includes(t.id))
      if (free) pick(free.id)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  return (
    <div className="lock">
      <button className="game-card__close icon-btn" onClick={onClose} aria-label="Tutup">
        <IconClose />
      </button>
      <p className="lock__eyebrow mono">kata rahasia</p>
      <h2 className="lock__title">Satu langkah lagi</h2>
      <p className="lock__note">{challenges.chest.lockPrompt}</p>
      <div className={`lock__slots is-${state}`} aria-live="polite">
        {[...target].map((_, k) => {
          const id = picked[k]
          const ch = id === undefined ? '' : tiles.find((t) => t.id === id).ch
          return (
            <button key={k} className={`lock__slot ${ch ? 'is-filled' : ''}`} onClick={() => unpick(k)} aria-label={ch ? `Hapus huruf ${ch}` : 'Kosong'}>
              {ch}
            </button>
          )
        })}
      </div>
      <div className="lock__tiles">
        {tiles.map((t) => (
          <button key={t.id} className="lock__tile" disabled={picked.includes(t.id)} onClick={() => pick(t.id)}>
            {t.ch}
          </button>
        ))}
      </div>
      <p className="lock__hint">{state === 'wrong' ? 'Belum pas. Coba susun ulang.' : state === 'right' ? 'Klik.' : 'Ketuk hurufnya, atau ketik langsung.'}</p>
    </div>
  )
}

// ------------------------------------------------------------------ montase foto
function Montage({ onDone }) {
  const items = challenges.chest.montage
  const [i, setI] = useState(0)
  const PER = 3200
  useEffect(() => {
    const id = setTimeout(() => (i + 1 < items.length ? setI(i + 1) : onDone()), PER)
    return () => clearTimeout(id)
  }, [i, items.length, onDone])
  return (
    <button className="montage" onClick={() => (i + 1 < items.length ? setI(i + 1) : onDone())} aria-label="Lanjut">
      {items.map((it, k) => {
        const ph = photos.find((p) => p.id === it.photoId) ?? photos[0]
        return (
          <figure key={k} className={`montage__frame ${k === i ? 'is-on' : k < i ? 'is-past' : ''}`}>
            <img src={ph.src} alt="" style={{ animationDuration: `${PER + 1200}ms` }} />
          </figure>
        )
      })}
      <p className="montage__line" key={i}>
        {items[i].line}
      </p>
      <span className="montage__skip mono">ketuk untuk lanjut</span>
    </button>
  )
}

// ------------------------------------------------------------------ hitungan hari
function DayCount({ onDone }) {
  const total = useMemo(daysTogether, [])
  const [n, setN] = useState(0)
  useEffect(() => {
    let raf
    const t0 = performance.now()
    const D = 2200
    const tick = (now) => {
      const k = Math.min(1, (now - t0) / D)
      setN(Math.round(total * (1 - Math.pow(1 - k, 3))))
      if (k < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    const id = setTimeout(onDone, D + 2600)
    return () => {
      cancelAnimationFrame(raf)
      clearTimeout(id)
    }
  }, [total, onDone])
  const since = new Date(`${exhibition.since}T00:00:00`).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })
  return (
    <button className="daycount" onClick={onDone} aria-label="Lanjut">
      <span className="daycount__num">{n.toLocaleString('id-ID')}</span>
      <span className="daycount__label">{challenges.chest.countLabel}</span>
      <span className="daycount__since mono">sejak {since}</span>
    </button>
  )
}

// ------------------------------------------------------------------ surat
function Letter({ onReply, onClose }) {
  const c = challenges.chest
  const base = 0.5
  const step = 0.9
  const endAt = base + c.message.length * step
  return (
    <div className="letter">
      <p className="letter__eyebrow mono">untuk kamu</p>
      <h2 className="letter__title">{c.title}</h2>
      {c.message.map((line, i) => (
        <p key={i} className="letter__line" style={{ animationDelay: `${base + i * step}s` }}>
          {line}
        </p>
      ))}
      {c.closing && word() && (
        <div className="letter__closing" style={{ animationDelay: `${endAt + 0.4}s` }}>
          <p>{c.closing}</p>
          <p className="letter__word" style={{ animationDelay: `${endAt + 1.3}s` }}>
            {word().toLowerCase()}.
          </p>
        </div>
      )}
      <p className="letter__from" style={{ animationDelay: `${endAt + 2.2}s` }}>
        — {c.from}
      </p>
      <div className="letter__actions" style={{ animationDelay: `${endAt + 2.8}s` }}>
        <button className="btn btn--primary" onClick={onReply}>
          Tulis balasan
        </button>
        <button className="btn btn--ghost" onClick={onClose}>
          Tutup
        </button>
      </div>
    </div>
  )
}

function Reply({ onBack, onClose }) {
  const [reply, setReply] = useState('')
  const to = challenges.chest.from
  return (
    <div className="letter letter--plain">
      <p className="letter__eyebrow mono">surat balasan</p>
      <h2 className="letter__title letter__title--small">Tulis pesan untuk {to}</h2>
      <textarea className="letter__input" value={reply} onChange={(e) => setReply(e.target.value)} placeholder="Tulis di sini…" rows={6} maxLength={600} autoFocus />
      <div className="letter__actions">
        <button className="btn btn--primary" disabled={!reply.trim()} onClick={() => downloadLetter(reply, to)}>
          Simpan sebagai kartu
        </button>
        <button className="btn btn--ghost" onClick={onBack}>
          Kembali
        </button>
        <button className="btn btn--ghost" onClick={onClose}>
          Tutup
        </button>
      </div>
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
    for (const w of para.split(' ')) {
      const test = line ? `${line} ${w}` : w
      if (ctx.measureText(test).width > W - 260 && line) {
        lines.push(line)
        line = w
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
