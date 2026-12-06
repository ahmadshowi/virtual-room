import { useEffect, useRef, useState } from 'react'
import { useStore } from '../../store'
import { challenges } from '../../data/challenges'
import { personById, partnerOf } from '../../data/exhibition'
import {
  GAME_TITLE,
  acceptInvite,
  declineInvite,
  quitDuo,
  inviteDuo,
  syncPick,
  syncScore,
  chooseWord,
  beginStroke,
  extendStroke,
  clearDrawing,
  sendGuess,
  revealAnswer,
  swapRoles,
  strokes,
  COLORS,
  DRAW_W,
  DRAW_H,
} from '../../lib/duo'
import { IconClose } from '../ui/icons'

/** Semua tampilan permainan berdua; dipasang sekali di App */
export default function DuoGames() {
  return (
    <>
      <InviteCard />
      <DuoModal />
    </>
  )
}

// ------------------------------------------------------------------ undangan masuk
function InviteCard() {
  const inv = useStore((s) => s.duoInvite)
  if (!inv) return null
  return (
    <div className="duo-invite" role="alertdialog" aria-labelledby="duo-invite-title">
      <span className="duo-invite__icon" aria-hidden="true">
        {inv.game === 'sync' ? '💞' : '🎨'}
      </span>
      <div>
        <p id="duo-invite-title" className="duo-invite__title">
          <b>{inv.from}</b> ngajak main <i>{GAME_TITLE[inv.game]}</i>
        </p>
        <div className="duo-invite__actions">
          <button className="btn btn--primary btn--small" onClick={acceptInvite}>
            Main
          </button>
          <button className="btn btn--ghost btn--on-dark btn--small" onClick={declineInvite}>
            Nanti
          </button>
        </div>
      </div>
    </div>
  )
}

// ------------------------------------------------------------------ bingkai modal
function DuoModal() {
  const duo = useStore((s) => s.duo)
  if (!duo) return null
  const title = GAME_TITLE[duo.game]
  return (
    <div className="modal duo" role="dialog" aria-modal="true" aria-label={title}>
      <div className={`game-card duo-card duo-card--${duo.game}`}>
        <button className="game-card__close icon-btn" onClick={quitDuo} aria-label="Keluar dari permainan">
          <IconClose />
        </button>
        {duo.phase === 'waiting' ? <Waiting game={duo.game} /> : duo.game === 'sync' ? <SyncGame duo={duo} /> : <DrawGame duo={duo} />}
      </div>
    </div>
  )
}

function Waiting({ game }) {
  const partner = useStore((s) => s.peers[0])
  return (
    <div className="duo-wait">
      <p className="game-card__eyebrow mono">{GAME_TITLE[game]}</p>
      <h2 className="game-card__title">Menunggu {partner?.name ?? 'pasanganmu'}…</h2>
      <p className="game-card__note">Undangan sudah dikirim. Permainan mulai begitu dia menekan “Main”.</p>
      <span className="duo-wait__dots bubble__dots" aria-hidden="true">
        <i />
        <i />
        <i />
      </span>
    </div>
  )
}

// ------------------------------------------------------------------ Seberapa Sinkron?
const LETTER = ['A', 'B', 'C', 'D', 'E', 'F']

function SyncGame({ duo }) {
  const me = useStore((s) => s.settings.person)
  const myName = personById(me).name
  const peerName = useStore((s) => s.peers[0]?.name)
  const theirName = peerName ?? partnerOf(me).name
  const qs = challenges.sync.questions

  if (duo.phase === 'done') {
    const { same, total, pct } = syncScore(duo)
    const res = challenges.sync.results.find((r) => pct >= r.min) ?? challenges.sync.results.at(-1)
    return (
      <div className="sync-done">
        <p className="game-card__eyebrow mono">{challenges.sync.title} · hasil</p>
        <div className="sync-meter" style={{ '--pct': pct }}>
          <span className="sync-meter__num">{pct}%</span>
          <span className="sync-meter__label mono">
            {same} dari {total} sama
          </span>
        </div>
        <h2 className="game-card__title">{res.title}</h2>
        <p className="sync-done__text">{res.text}</p>
        <ol className="sync-recap">
          {qs.map((q, i) => {
            const a = duo.mine[i]
            const b = duo.theirs[i]
            return (
              <li key={i} className={a === b ? 'is-same' : ''}>
                <span>{q.q}</span>
                <small>
                  {myName}: {q.options[a] ?? '—'} · {theirName}: {q.options[b] ?? '—'}
                </small>
              </li>
            )
          })}
        </ol>
        <div className="duo-actions">
          <button className="btn btn--primary" onClick={() => inviteDuo('sync')}>
            Main lagi
          </button>
          <button className="btn btn--ghost" onClick={quitDuo}>
            Selesai
          </button>
        </div>
      </div>
    )
  }

  const q = qs[duo.i]
  const mine = duo.mine[duo.i]
  const theirs = duo.theirs[duo.i]
  const revealed = mine !== undefined && theirs !== undefined
  const same = revealed && mine === theirs
  return (
    <div className="sync">
      <p className="game-card__eyebrow mono">
        {challenges.sync.title} · {duo.i + 1}/{qs.length}
      </p>
      <div className="sync__progress" aria-hidden="true">
        {qs.map((_, k) => (
          <i key={k} className={k < duo.i ? (duo.mine[k] === duo.theirs[k] ? 'is-same' : 'is-diff') : k === duo.i ? 'is-now' : ''} />
        ))}
      </div>
      <h2 className="game-card__title" key={duo.i}>
        {q.q}
      </h2>
      <div className="sync__options">
        {q.options.map((o, k) => {
          const cls = [
            'sync__option',
            mine === k ? 'is-mine' : '',
            revealed && theirs === k ? 'is-theirs' : '',
            revealed && mine === k && theirs === k ? 'is-match' : '',
            mine !== undefined && mine !== k && !(revealed && theirs === k) ? 'is-dim' : '',
          ].join(' ')
          return (
            <button key={k} className={cls} onClick={() => syncPick(k)} disabled={mine !== undefined}>
              <span className="sync__letter mono">{LETTER[k]}</span>
              <span className="sync__text">{o}</span>
              <span className="sync__who">
                {mine === k && <em className="is-me">{myName}</em>}
                {revealed && theirs === k && <em className="is-them">{theirName}</em>}
              </span>
            </button>
          )
        })}
      </div>
      <p className={`sync__status ${revealed ? (same ? 'is-same' : 'is-diff') : ''}`} aria-live="polite">
        {revealed
          ? same
            ? 'Sama! 💞'
            : 'Beda nih. Nanti dibahas ya.'
          : mine !== undefined
            ? `Menunggu jawaban ${theirName}…`
            : theirs !== undefined
              ? `${theirName} sudah menjawab. Giliranmu.`
              : 'Pilih jawabanmu. Jawaban dibuka bersamaan.'}
      </p>
    </div>
  )
}

// ------------------------------------------------------------------ Tebak Gambar
function DrawGame({ duo }) {
  const me = useStore((s) => s.settings.person)
  const peerName = useStore((s) => s.peers[0]?.name)
  const theirName = peerName ?? partnerOf(me).name
  const drawer = duo.drawer

  if (duo.phase === 'pick') {
    return (
      <div className="draw-pick">
        <p className="game-card__eyebrow mono">{challenges.draw.title} · giliranmu menggambar</p>
        <h2 className="game-card__title">Pilih yang mau digambar</h2>
        <p className="game-card__note">{theirName} tidak bisa melihat pilihan ini.</p>
        <div className="draw-pick__words">
          {duo.choices.map((w) => (
            <button key={w} className="draw-pick__word" onClick={() => chooseWord(w)}>
              {w}
            </button>
          ))}
        </div>
      </div>
    )
  }
  if (duo.phase === 'wait') {
    return (
      <div className="duo-wait">
        <p className="game-card__eyebrow mono">{challenges.draw.title} · kamu menebak</p>
        <h2 className="game-card__title">{theirName} sedang memilih kata…</h2>
        <span className="duo-wait__dots bubble__dots" aria-hidden="true">
          <i />
          <i />
          <i />
        </span>
      </div>
    )
  }

  const finished = duo.phase === 'won' || duo.phase === 'revealed'
  return (
    <div className="draw">
      <div className="draw__head">
        <p className="game-card__eyebrow mono">
          {challenges.draw.title} · {drawer ? 'kamu menggambar' : `${theirName} menggambar`}
        </p>
        <h2 className="game-card__title draw__word">
          {finished ? (
            <>
              {duo.phase === 'won' ? 'Benar! ' : 'Jawabannya: '}
              <span className="draw__answer">{duo.answer}</span>
            </>
          ) : drawer ? (
            <>
              Gambar: <span className="draw__answer">{duo.answer}</span>
            </>
          ) : (
            <span className="draw__mask mono" aria-label={`${duo.len} huruf`}>
              {(duo.mask || '_'.repeat(duo.len)).split('').map((c, i) => (c === ' ' ? <i key={i} className="gap" /> : <i key={i} />))}
            </span>
          )}
        </h2>
      </div>
      <DrawCanvas canDraw={drawer && !finished} v={duo.v} />
      {drawer && !finished && <DrawTools />}
      <Guesses duo={duo} drawer={drawer} finished={finished} theirName={theirName} />
      {finished && (
        <div className="duo-actions">
          <button className="btn btn--primary" onClick={swapRoles}>
            {drawer ? `Gantian, ${theirName} gambar` : 'Gantian, aku gambar'}
          </button>
          <button className="btn btn--ghost" onClick={quitDuo}>
            Selesai
          </button>
        </div>
      )}
    </div>
  )
}

let toolState = { c: 0, w: 8 }

function DrawTools() {
  const [, force] = useState(0)
  const set = (patch) => {
    toolState = { ...toolState, ...patch }
    force((n) => n + 1)
  }
  return (
    <div className="draw-tools">
      <div className="draw-tools__colors" role="radiogroup" aria-label="Warna">
        {COLORS.map((c, i) => (
          <button
            key={c}
            role="radio"
            aria-checked={toolState.c === i}
            aria-label={i === COLORS.length - 1 ? 'Penghapus' : `Warna ${i + 1}`}
            className={`draw-tools__color ${toolState.c === i ? 'is-on' : ''} ${i === COLORS.length - 1 ? 'is-eraser' : ''}`}
            style={{ '--c': c }}
            onClick={() => set({ c: i, w: i === COLORS.length - 1 ? 28 : toolState.w === 28 ? 8 : toolState.w })}
          />
        ))}
      </div>
      <div className="draw-tools__sizes" role="radiogroup" aria-label="Ketebalan">
        {[4, 8, 16].map((w) => (
          <button key={w} role="radio" aria-checked={toolState.w === w} className={`draw-tools__size ${toolState.w === w ? 'is-on' : ''}`} onClick={() => set({ w })} aria-label={`Tebal ${w}`}>
            <i style={{ width: w, height: w }} />
          </button>
        ))}
      </div>
      <button className="btn btn--ghost btn--small" onClick={clearDrawing}>
        Hapus semua
      </button>
      <button className="btn btn--ghost btn--small" onClick={revealAnswer}>
        Kasih tahu jawaban
      </button>
    </div>
  )
}

/** Kanvas gambar: penggambar menggores, penebak melihat goresan masuk langsung */
function DrawCanvas({ canDraw, v }) {
  const ref = useRef()
  const drawing = useRef(false)

  useEffect(() => {
    const c = ref.current
    const ctx = c.getContext('2d')
    const k = c.width / DRAW_W
    ctx.fillStyle = '#fbf8f1'
    ctx.fillRect(0, 0, c.width, c.height)
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    for (const s of strokes) {
      ctx.strokeStyle = COLORS[s.c] ?? COLORS[0]
      ctx.lineWidth = s.w * k
      ctx.beginPath()
      ctx.moveTo(s.p[0] * k, s.p[1] * k)
      if (s.p.length === 2) ctx.lineTo(s.p[0] * k + 0.1, s.p[1] * k)
      for (let i = 2; i < s.p.length; i += 2) ctx.lineTo(s.p[i] * k, s.p[i + 1] * k)
      ctx.stroke()
    }
  }, [v])

  const toLocal = (e) => {
    const r = ref.current.getBoundingClientRect()
    return [Math.round(((e.clientX - r.left) / r.width) * DRAW_W), Math.round(((e.clientY - r.top) / r.height) * DRAW_H)]
  }
  return (
    <canvas
      ref={ref}
      className={`draw__canvas ${canDraw ? 'is-live' : ''}`}
      width={DRAW_W}
      height={DRAW_H}
      onPointerDown={(e) => {
        if (!canDraw) return
        e.currentTarget.setPointerCapture(e.pointerId)
        drawing.current = true
        beginStroke(toolState.c, toolState.w, ...toLocal(e))
      }}
      onPointerMove={(e) => {
        if (!drawing.current || !canDraw) return
        const [x, y] = toLocal(e)
        const s = strokes[strokes.length - 1]
        // Lewati titik yang terlalu rapat (hemat kiriman)
        if (s && Math.hypot(x - s.p[s.p.length - 2], y - s.p[s.p.length - 1]) < 4) return
        extendStroke(x, y)
      }}
      onPointerUp={() => (drawing.current = false)}
      onPointerCancel={() => (drawing.current = false)}
    />
  )
}

function Guesses({ duo, drawer, finished, theirName }) {
  const [text, setText] = useState('')
  const list = useRef()
  useEffect(() => {
    list.current?.scrollTo({ left: list.current.scrollWidth, behavior: 'smooth' })
  }, [duo.guesses.length])
  return (
    <div className="guesses">
      <ol className="guesses__list" ref={list} aria-live="polite">
        {duo.guesses.length === 0 && <li className="guesses__empty">{drawer ? `Tebakan ${theirName} muncul di sini.` : 'Tebakanmu muncul di sini.'}</li>}
        {duo.guesses.map((g, i) => (
          <li key={i} className={finished && i === duo.guesses.length - 1 && duo.phase === 'won' ? 'is-right' : ''}>
            {g.text}
          </li>
        ))}
      </ol>
      {!drawer && !finished && (
        <form
          className="guesses__form"
          onSubmit={(e) => {
            e.preventDefault()
            sendGuess(text)
            setText('')
          }}
        >
          <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Ketik tebakanmu…" maxLength={40} autoFocus autoComplete="off" enterKeyHint="send" />
          <button className="btn btn--primary btn--small" type="submit" disabled={!text.trim()}>
            Tebak
          </button>
        </form>
      )}
    </div>
  )
}
