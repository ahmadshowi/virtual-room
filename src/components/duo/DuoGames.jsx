import { useEffect, useRef, useState } from 'react'
import { useStore } from '../../store'
import { challenges } from '../../data/challenges'
import { exhibition, personById, partnerOf } from '../../data/exhibition'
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
  syncQuestions,
  memPhotos,
  memFlip,
  memBest,
  cardsNext,
  replayDuo,
  RPS,
  rpsPick,
  rpsTally,
  rpsDare,
  emojiPuzzle,
  emojiGuess,
  emojiSkip,
  catchScore,
  catchBest,
} from '../../lib/duo'
import CatchCanvas from './CatchCanvas'
import { photos } from '../../data/photos'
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

const GAME_ICON = { sync: '💞', draw: '🎨', who: '🙋', memory: '🃏', cards: '💬', rps: '✌️', emoji: '🤔', catch: '💗' }
const photoById = Object.fromEntries(photos.map((p) => [p.id, p]))

// ------------------------------------------------------------------ undangan masuk
function InviteCard() {
  const inv = useStore((s) => s.duoInvite)
  if (!inv) return null
  return (
    <div className="duo-invite" role="alertdialog" aria-labelledby="duo-invite-title">
      <span className="duo-invite__icon" aria-hidden="true">
        {GAME_ICON[inv.game] ?? '🎲'}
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
        {duo.phase === 'waiting' ? (
          <Waiting game={duo.game} />
        ) : duo.phase === 'deal' ? (
          <Dealing game={duo.game} />
        ) : duo.game === 'sync' || duo.game === 'who' ? (
          <SyncGame duo={duo} />
        ) : duo.game === 'memory' ? (
          <MemoryGame duo={duo} />
        ) : duo.game === 'cards' ? (
          <CardsGame duo={duo} />
        ) : duo.game === 'rps' ? (
          <RpsGame duo={duo} />
        ) : duo.game === 'emoji' ? (
          <EmojiGame duo={duo} />
        ) : duo.game === 'catch' ? (
          <CatchGame duo={duo} />
        ) : (
          <DrawGame duo={duo} />
        )}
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

function Dealing({ game }) {
  const partner = useStore((s) => s.peers[0])
  return (
    <div className="duo-wait">
      <p className="game-card__eyebrow mono">{GAME_TITLE[game]}</p>
      <h2 className="game-card__title">{partner?.name ?? 'Pasanganmu'} sedang mengocok kartu…</h2>
      <span className="duo-wait__dots bubble__dots" aria-hidden="true">
        <i />
        <i />
        <i />
      </span>
    </div>
  )
}

// ------------------------------------------------------------------ Seberapa Sinkron? / Siapa yang Paling…?
const LETTER = ['A', 'B', 'C', 'D', 'E', 'F']

function SyncGame({ duo }) {
  const me = useStore((s) => s.settings.person)
  const myName = personById(me).name
  const peerName = useStore((s) => s.peers[0]?.name)
  const theirName = peerName ?? partnerOf(me).name
  const qs = syncQuestions(duo.game)
  const cfg = challenges[duo.game]
  const who = duo.game === 'who'

  if (duo.phase === 'done') {
    const { same, total, pct } = syncScore(duo)
    const res = cfg.results.find((r) => pct >= r.min) ?? cfg.results.at(-1)
    return (
      <div className="sync-done">
        <p className="game-card__eyebrow mono">{cfg.title} · hasil</p>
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
          <button className="btn btn--primary" onClick={() => inviteDuo(duo.game)}>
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
    <div className={`sync ${who ? 'sync--who' : ''}`}>
      <p className="game-card__eyebrow mono">
        {cfg.title} · {duo.i + 1}/{qs.length}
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
              {!who && <span className="sync__letter mono">{LETTER[k]}</span>}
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
              : who
                ? 'Pilih salah satu nama. Jawaban dibuka bersamaan.'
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

// ------------------------------------------------------------------ Memori Foto
function MemoryGame({ duo }) {
  const me = useStore((s) => s.settings.person)
  const peerName = useStore((s) => s.peers[0]?.name)
  const ids = memPhotos()
  const name = (p) => (p === me ? 'Kamu' : (peerName ?? personById(p).name))
  const myTurn = duo.solo || duo.turn === me
  const pairs = ids.length

  if (duo.phase === 'done') {
    const a = exhibition.people[0].id
    const b = exhibition.people[1].id
    const best = memBest()
    return (
      <div className="mem-done">
        <p className="game-card__eyebrow mono">{challenges.memory.title} · selesai</p>
        <h2 className="game-card__title">Semua kenangan ketemu pasangannya</h2>
        {duo.solo ? (
          <p className="game-card__note">
            {duo.moves} langkah{duo.newBest ? ' — rekor baru!' : best ? ` · rekormu ${best} langkah` : ''}
          </p>
        ) : (
          <div className="mem-score">
            {[a, b].map((p) => (
              <div key={p} className={`mem-score__cell mem-score__cell--${p}`}>
                <span className="mem-score__num">{duo.scores[p] ?? 0}</span>
                <span className="mem-score__name mono">{personById(p).name}</span>
              </div>
            ))}
          </div>
        )}
        <div className="mem-gallery">
          {ids.map((id) => (
            <img key={id} src={photoById[id]?.thumb} alt="" />
          ))}
        </div>
        <div className="duo-actions">
          <button className="btn btn--primary" onClick={() => replayDuo('memory')}>
            Main lagi
          </button>
          <button className="btn btn--ghost" onClick={quitDuo}>
            Selesai
          </button>
        </div>
      </div>
    )
  }

  const found = Object.keys(duo.matched).length / 2
  return (
    <div className="mem">
      <p className="game-card__eyebrow mono">
        {challenges.memory.title} · {found}/{pairs} pasang · {duo.moves} langkah
      </p>
      <h2 className="game-card__title mem__turn">
        {duo.solo ? 'Cari pasangan fotonya' : myTurn ? 'Giliranmu' : `Giliran ${name(duo.turn)}`}
      </h2>
      <div className={`mem__grid ${myTurn ? '' : 'is-waiting'}`}>
        {duo.order.map((pi, i) => {
          const up = duo.open.includes(i) || duo.matched[i] !== undefined
          const by = duo.matched[i]
          const photo = photoById[ids[pi]]
          return (
            <button
              key={i}
              className={`mem-card ${up ? 'is-up' : ''} ${by ? `is-matched is-by-${by}` : ''}`}
              onClick={() => memFlip(i)}
              disabled={!myTurn || up}
              aria-label={up ? (photo?.title ?? 'Foto') : `Kartu ${i + 1}`}
            >
              <span className="mem-card__inner">
                <span className="mem-card__back" aria-hidden="true">
                  ♥
                </span>
                <span className="mem-card__front" style={{ backgroundImage: `url(${photo?.thumb})` }} />
              </span>
            </button>
          )
        })}
      </div>
      {!duo.solo && (
        <p className="mem__scores mono">
          {exhibition.people.map((p) => `${p.name} ${duo.scores[p.id] ?? 0}`).join(' · ')}
        </p>
      )}
    </div>
  )
}

// ------------------------------------------------------------------ Kartu Cerita
const CARD_TONE = { Manis: 'pink', Lucu: 'sun', Dalam: 'night', 'Masa depan': 'sea' }

function CardsGame({ duo }) {
  const me = useStore((s) => s.settings.person)
  const peerName = useStore((s) => s.peers[0]?.name)
  const deck = challenges.cards.deck
  const card = duo.i >= 0 ? deck[duo.order[duo.i]] : null
  const byName = duo.by === me ? 'Kamu' : (peerName ?? (duo.by ? personById(duo.by).name : ''))
  return (
    <div className="cards">
      <p className="game-card__eyebrow mono">
        {challenges.cards.title}
        {card ? ` · kartu ${duo.i + 1}/${deck.length}` : ''}
      </p>
      <div className="cards__stage">
        <div className="cards__deck" aria-hidden="true">
          <i />
          <i />
          <i />
        </div>
        {card ? (
          <div key={duo.i} className={`story-card story-card--${CARD_TONE[card.cat] ?? 'pink'}`}>
            <span className="story-card__cat mono">{card.cat}</span>
            <p className="story-card__text">{card.text}</p>
            {!duo.solo && <span className="story-card__by mono">diambil {byName}</span>}
          </div>
        ) : (
          <div className="story-card story-card--empty">
            <p className="story-card__text">
              {duo.solo ? 'Ambil kartu, jawab dalam hati — atau tulis jawabanmu dan kirim ke pasangan.' : 'Ambil kartu bergantian. Jawab sambil ngobrol, pakai chat juga boleh.'}
            </p>
          </div>
        )}
      </div>
      <div className="duo-actions">
        <button className="btn btn--primary" onClick={cardsNext}>
          {card ? 'Kartu berikutnya' : 'Ambil kartu'}
        </button>
        <button className="btn btn--ghost" onClick={quitDuo}>
          Selesai
        </button>
      </div>
    </div>
  )
}

function usePartnerName() {
  const me = useStore((s) => s.settings.person)
  const peerName = useStore((s) => s.peers[0]?.name)
  return { me, myName: personById(me).name, theirName: peerName ?? partnerOf(me).name }
}

// ------------------------------------------------------------------ Suit!
function RpsGame({ duo }) {
  const { myName, theirName } = usePartnerName()
  const t = rpsTally(duo)
  const need = challenges.rps.winsNeeded

  if (duo.phase === 'done') {
    const won = t.me > t.them
    return (
      <div className="rps-done">
        <p className="game-card__eyebrow mono">{challenges.rps.title} · hasil</p>
        <h2 className="game-card__title">{won ? 'Kamu menang! 🎉' : `${theirName} menang!`}</h2>
        <p className="rps__tally mono">
          {myName} {t.me} — {t.them} {theirName}
        </p>
        <div className="dare-card">
          <span className="dare-card__label mono">Hukuman untuk {won ? theirName : 'kamu'}</span>
          <p className="dare-card__text">{rpsDare(duo)}</p>
        </div>
        <div className="duo-actions">
          <button className="btn btn--primary" onClick={() => inviteDuo('rps')}>
            Suit lagi
          </button>
          <button className="btn btn--ghost" onClick={quitDuo}>
            Selesai
          </button>
        </div>
      </div>
    )
  }

  const mine = duo.mine[duo.round]
  const theirs = duo.theirs[duo.round]
  const revealed = mine !== undefined && theirs !== undefined
  const result = !revealed ? null : mine === theirs ? 'Seri!' : (mine + 3 - theirs) % 3 === 1 ? 'Kamu menang ronde ini' : `${theirName} menang ronde ini`
  return (
    <div className="rps">
      <p className="game-card__eyebrow mono">
        {challenges.rps.title} · ronde {duo.round + 1} · pertama menang {need}
      </p>
      <div className="rps__score">
        <div className="rps__side">
          <span className="rps__name mono">{myName}</span>
          <span className="rps__pips">{Array.from({ length: need }, (_, k) => <i key={k} className={k < t.me ? 'is-on' : ''} />)}</span>
        </div>
        <div className="rps__arena" key={`r${duo.round}`}>
          <span className={`rps__hand rps__hand--me ${revealed ? 'is-shown' : mine !== undefined ? 'is-ready' : ''}`}>{revealed ? RPS[mine].icon : '✊'}</span>
          <span className="rps__vs mono">vs</span>
          <span className={`rps__hand rps__hand--them ${revealed ? 'is-shown' : theirs !== undefined ? 'is-ready' : ''}`}>{revealed ? RPS[theirs].icon : '✊'}</span>
        </div>
        <div className="rps__side rps__side--them">
          <span className="rps__name mono">{theirName}</span>
          <span className="rps__pips">{Array.from({ length: need }, (_, k) => <i key={k} className={k < t.them ? 'is-on' : ''} />)}</span>
        </div>
      </div>
      <p className="rps__status" aria-live="polite">
        {result ?? (mine !== undefined ? `Menunggu ${theirName}…` : theirs !== undefined ? `${theirName} sudah siap. Pilih!` : 'Pilih tanganmu. Dibuka bersamaan.')}
      </p>
      <div className="rps__picks">
        {RPS.map((r, k) => (
          <button key={k} className={`rps__pick ${mine === k ? 'is-mine' : ''}`} onClick={() => rpsPick(k)} disabled={mine !== undefined}>
            <span className="rps__icon">{r.icon}</span>
            <span className="rps__label mono">{r.name}</span>
          </button>
        ))}
      </div>
    </div>
  )
}

// ------------------------------------------------------------------ Tebak Emoji
function EmojiGame({ duo }) {
  const { me, theirName } = usePartnerName()
  const [text, setText] = useState('')
  const [shake, setShake] = useState(0)
  const inputRef = useRef(null)
  useEffect(() => {
    setText('')
    inputRef.current?.focus()
  }, [duo.i])

  const score = (p) => duo.scores[p] ?? 0
  const other = partnerOf(me).id

  if (duo.phase === 'done') {
    const a = score(me)
    const b = score(other)
    return (
      <div className="emoji-done">
        <p className="game-card__eyebrow mono">{challenges.emoji.title} · hasil</p>
        <h2 className="game-card__title">{duo.solo ? `${a} dari ${duo.order.length} benar` : a === b ? 'Seri! Sama-sama jago' : a > b ? 'Kamu paling cepat! ⚡' : `${theirName} paling cepat! ⚡`}</h2>
        {!duo.solo && (
          <div className="mem-score">
            <div className="mem-score__cell mem-score__cell--a">
              <span className="mem-score__num">{a}</span>
              <span className="mem-score__name mono">Kamu</span>
            </div>
            <div className="mem-score__cell mem-score__cell--b">
              <span className="mem-score__num">{b}</span>
              <span className="mem-score__name mono">{theirName}</span>
            </div>
          </div>
        )}
        <div className="duo-actions">
          <button className="btn btn--primary" onClick={() => replayDuo('emoji')}>
            Main lagi
          </button>
          <button className="btn btn--ghost" onClick={quitDuo}>
            Selesai
          </button>
        </div>
      </div>
    )
  }

  const pz = emojiPuzzle(duo)
  const whoSolved = Object.keys(duo.solved)
  const submit = (e) => {
    e.preventDefault()
    if (!text.trim()) return
    if (!emojiGuess(text)) {
      setShake((n) => n + 1)
      setText('')
    }
  }
  return (
    <div className="emoji-game">
      <p className="game-card__eyebrow mono">
        {challenges.emoji.title} · {duo.i + 1}/{duo.order.length}
        {!duo.solo && ` · kamu ${score(me)} · ${theirName} ${score(other)}`}
      </p>
      <div className="emoji-game__stage" key={`s${duo.i}`}>
        <span className="emoji-game__cat mono">{pz.cat}</span>
        <p className="emoji-game__emoji">{pz.e}</p>
        {duo.reveal && (
          <p className="emoji-game__answer">
            {pz.a[0]}
            <small className="mono">
              {whoSolved.length === 0 ? 'nggak ada yang nebak' : whoSolved.length === 2 ? 'kalian berdua benar!' : whoSolved[0] === me ? 'kamu benar!' : `${theirName} duluan!`}
            </small>
          </p>
        )}
      </div>
      <form className={`emoji-game__form ${shake ? 'is-shake' : ''}`} key={`f${shake}`} onSubmit={submit}>
        <input ref={inputRef} value={text} onChange={(e) => setText(e.target.value.slice(0, 40))} placeholder="Tebakanmu…" disabled={duo.reveal} autoFocus />
        <button className="btn btn--primary" type="submit" disabled={duo.reveal || !text.trim()}>
          Tebak
        </button>
        <button className="btn btn--ghost" type="button" onClick={emojiSkip} disabled={duo.reveal}>
          Nyerah
        </button>
      </form>
    </div>
  )
}

// ------------------------------------------------------------------ Tangkap Hati
function CatchGame({ duo }) {
  const { theirName } = usePartnerName()
  if (duo.phase === 'done') {
    const best = catchBest()
    const win = duo.my > (duo.their ?? 0)
    const tie = duo.my === duo.their
    return (
      <div className="catch-done">
        <p className="game-card__eyebrow mono">{challenges.catch.title} · hasil</p>
        <h2 className="game-card__title">
          {duo.solo ? (duo.newBest ? 'Rekor baru! 🏆' : 'Waktu habis!') : tie ? 'Seri!' : win ? 'Kamu menang! 🏆' : `${theirName} menang!`}
        </h2>
        {duo.solo ? (
          <p className="game-card__note">
            Skormu <b>{duo.my}</b> · rekor {Math.max(best, duo.my)}
          </p>
        ) : (
          <div className="mem-score">
            <div className="mem-score__cell mem-score__cell--a">
              <span className="mem-score__num">{duo.my}</span>
              <span className="mem-score__name mono">Kamu</span>
            </div>
            <div className="mem-score__cell mem-score__cell--b">
              <span className="mem-score__num">{duo.their}</span>
              <span className="mem-score__name mono">{theirName}</span>
            </div>
          </div>
        )}
        <div className="duo-actions">
          <button className="btn btn--primary" onClick={() => replayDuo('catch')}>
            Main lagi
          </button>
          <button className="btn btn--ghost" onClick={quitDuo}>
            Selesai
          </button>
        </div>
      </div>
    )
  }
  return (
    <div className="catch">
      <p className="game-card__eyebrow mono">
        {challenges.catch.title} · skormu {duo.my}
        {!duo.solo && ` · ${theirName} ${duo.their ?? 0}${duo.theirDone ? ' (selesai)' : ''}`}
      </p>
      <CatchCanvas key={duo.run} seed={duo.seed} startAt={duo.startAt} seconds={challenges.catch.seconds} onScore={catchScore} />
      <p className="catch__help">{duo.myDone ? `Menunggu ${theirName} selesai…` : 'Geser jari / mouse, atau ← → untuk menggerakkan keranjang. Hindari 💔'}</p>
    </div>
  )
}
