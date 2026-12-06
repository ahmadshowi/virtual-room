import { useEffect, useRef, useState } from 'react'
import { store, useStore } from '../../store'
import { sendChat, setTyping, markChatSeen } from '../../lib/net'
import { shareInvite } from '../../lib/share'
import { partnerOf } from '../../data/exhibition'
import { unlockPointer } from '../../hooks/useGameControls'
import { playUiClick } from '../../lib/audio'
import { IconClose } from '../ui/icons'

/** Pasangan di ruang ini (museum berdua → paling banyak satu) */
export const usePartner = () => useStore((s) => s.peers[0] ?? null)
const useOnline = () => useStore((s) => s.netStatus === 'online')

export function openChat() {
  unlockPointer()
  markChatSeen()
  store.set({ chatOpen: true, chatUnread: 0 })
}
export const closeChat = () => store.set({ chatOpen: false })

// ------------------------------------------------------------------ penanda pasangan (kiri atas)
export function PartnerChip() {
  const partner = usePartner()
  const online = useOnline()
  const status = useStore((s) => s.netStatus)
  const myPerson = useStore((s) => s.settings.person)
  const notice = useStore((s) => s.netToast)
  const [flash, setFlash] = useState(null)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    if (!notice) return
    setFlash(notice)
    const id = setTimeout(() => setFlash(null), 3200)
    return () => clearTimeout(id)
  }, [notice])

  if (status === 'off') return null
  if (status === 'offline')
    return (
      <div className="partner">
        <span className="partner__chip is-away" title="Jalan bareng & ngobrol butuh server berdua (npm start / hosting Node). Lihat README bagian 1b.">
          <i aria-hidden="true" /> Mode sendiri
        </span>
      </div>
    )
  const other = partnerOf(myPerson)

  const invite = async () => {
    unlockPointer()
    const r = await shareInvite()
    if (r === 'copied') {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }

  return (
    <div className="partner">
      {status === 'full' ? (
        <span className="partner__chip is-away">Ruang ini sudah terisi dua orang</span>
      ) : !online ? (
        <span className="partner__chip is-away">
          <i aria-hidden="true" /> Menyambung…
        </span>
      ) : partner ? (
        <button className="partner__chip is-here" onClick={openChat} title="Ngobrol">
          <i aria-hidden="true" />
          <b>{partner.name}</b>
          <span>{partner.inside ? 'di dalam' : 'di pintu masuk'}</span>
        </button>
      ) : (
        <button className="partner__chip is-away" onClick={invite}>
          <i aria-hidden="true" />
          <b>{other.name}</b>
          <span>{copied ? 'tautan disalin' : 'belum datang · undang'}</span>
        </button>
      )}
      {flash && (
        <span className={`partner__notice is-${flash.kind}`} key={flash.n} role="status">
          {flash.title}
        </span>
      )}
    </div>
  )
}

// ------------------------------------------------------------------ tombol obrolan (kanan atas)
export function ChatButton() {
  const online = useOnline()
  const unread = useStore((s) => s.chatUnread)
  const open = useStore((s) => s.chatOpen)
  if (!online) return null
  return (
    <button
      className={`icon-btn chat-btn ${open ? 'is-on' : ''}`}
      onClick={() => (open ? closeChat() : openChat())}
      aria-label={unread ? `Obrolan, ${unread} pesan baru` : 'Obrolan'}
      title="Ngobrol (Enter)"
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M5 5.5h14a1.5 1.5 0 0 1 1.5 1.5v8.5A1.5 1.5 0 0 1 19 17h-7.5L7 20.5V17H5a1.5 1.5 0 0 1-1.5-1.5V7A1.5 1.5 0 0 1 5 5.5Z" />
      </svg>
      {unread > 0 && <span className="chat-btn__badge">{unread > 9 ? '9+' : unread}</span>}
    </button>
  )
}

// ------------------------------------------------------------------ panel obrolan
const QUICK_INSIDE = [(room) => `Aku di ${room}, sini deh`, () => 'Lihat foto yang ini 👀', () => 'Ayo ke peti bareng', () => 'Kangen ❤︎']
const QUICK_DOOR = [() => 'Aku udah di depan pintu', () => 'Masuk bareng yuk', () => 'Bentar ya, 5 menit lagi', () => 'Kangen ❤︎']

const fmtTime = (ts) => new Date(ts).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })

export function ChatPanel() {
  const open = useStore((s) => s.chatOpen)
  const online = useOnline()
  const chat = useStore((s) => s.chat)
  const partner = usePartner()
  const typing = useStore((s) => (partner ? !!s.typing[partner.id] : false))
  const room = useStore((s) => s.room)
  const atDoor = useStore((s) => s.phase !== 'playing')
  const myPerson = useStore((s) => s.settings.person)
  const [text, setText] = useState('')
  const [failed, setFailed] = useState(false)
  const list = useRef()
  const input = useRef()

  useEffect(() => {
    if (open) store.set({ chatUnread: 0 })
    else setTyping(false)
  }, [open])
  // Pesan masuk saat panel terbuka = langsung terbaca
  useEffect(() => {
    if (open && chat.length) markChatSeen()
  }, [open, chat.length])
  useEffect(() => {
    list.current?.scrollTo({ top: list.current.scrollHeight, behavior: 'smooth' })
  }, [chat.length, typing, open])

  if (!open || !online) return null
  const otherName = partner?.name ?? partnerOf(myPerson).name

  const submit = (value) => {
    if (!value.trim()) return
    if (sendChat(value)) {
      playUiClick()
      setText('')
      setFailed(false)
      input.current?.focus()
    } else setFailed(true)
  }

  return (
    <aside className="chat" aria-label="Obrolan">
      <header className="chat__head">
        <span className={`chat__dot ${partner ? 'is-here' : ''}`} aria-hidden="true" />
        <div>
          <b>{otherName}</b>
          <small>{typing ? 'sedang mengetik…' : partner ? (partner.inside ? 'di dalam museum' : 'di pintu masuk') : 'belum datang · pesanmu tetap sampai'}</small>
        </div>
        <button className="chat__close icon-btn" onClick={closeChat} aria-label="Tutup obrolan">
          <IconClose />
        </button>
      </header>

      <ol className="chat__list" ref={list}>
        {chat.length === 0 && <li className="chat__empty">{partner ? `Sapa ${otherName} duluan.` : `Tinggalkan pesan. ${otherName} bisa baca begitu datang.`}</li>}
        {chat.map((m, i) => {
          const prev = chat[i - 1]
          const grouped = prev && prev.person === m.person && m.ts - prev.ts < 120000
          return (
            <li key={m.id} className={`chat__msg ${m.mine ? 'is-mine' : ''} ${grouped ? 'is-grouped' : ''}`}>
              <span className="chat__text">{m.text}</span>
              {!grouped && <time className="mono">{fmtTime(m.ts)}</time>}
            </li>
          )
        })}
        {typing && (
          <li className="chat__msg chat__msg--typing" aria-label={`${otherName} sedang mengetik`}>
            <span className="chat__text">
              <span className="bubble__dots">
                <i />
                <i />
                <i />
              </span>
            </span>
          </li>
        )}
      </ol>

      {(
        <div className="chat__quick">
          {(atDoor ? QUICK_DOOR : QUICK_INSIDE).map((q, i) => {
            const t = q(room)
            return (
              <button key={i} type="button" onClick={() => submit(t)}>
                {t}
              </button>
            )
          })}
        </div>
      )}

      <form
        className="chat__form"
        onSubmit={(e) => {
          e.preventDefault()
          submit(text)
        }}
      >
        <input
          ref={input}
          autoFocus
          value={text}
          maxLength={280}
          placeholder={`Tulis pesan untuk ${otherName}…`}
          autoComplete="off"
          enterKeyHint="send"
          onChange={(e) => {
            setText(e.target.value)
            setTyping(!!e.target.value.trim())
          }}
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              e.stopPropagation()
              closeChat()
            }
          }}
        />
        <button className="chat__send" type="submit" disabled={!text.trim()} aria-label="Kirim">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M4 12 20 4l-5 16-3.5-6.5L4 12Z" />
          </svg>
        </button>
      </form>
      {failed && <p className="chat__fail">Belum terkirim, koneksi lagi putus. Coba lagi sebentar.</p>}
    </aside>
  )
}
