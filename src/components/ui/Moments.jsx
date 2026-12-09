import { useEffect, useState } from 'react'
import { store, useStore } from '../../store'
import { exhibition } from '../../data/exhibition'
import { TOUR_DURATION, TOUR_END_HOLD, tourElapsed, stopTour } from '../../lib/tourPath'
import { releaseLantern, LANTERN_TEXT_MAX } from '../../lib/lanterns'
import { IconClose } from './icons'

const names = () => exhibition.people.map((p) => p.name).join(' & ')
const fmtLong = (d) => d.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })

/**
 * Tampilan tur sinematik (mode rekam): hitung mundur supaya sempat mulai rekam layar,
 * bilah sinema, teks yang muncul bergantian, lalu kartu penutup.
 */
export function TourOverlay() {
  const tour = useStore((s) => s.tour)
  const lanterns = useStore((s) => s.lanterns.length)
  const [el, setEl] = useState(-3)
  useEffect(() => {
    if (!tour) return
    const id = setInterval(() => setEl(tourElapsed()), 100)
    return () => clearInterval(id)
  }, [tour])
  if (!tour) return null

  const since = new Date(exhibition.since)
  const days = Math.max(0, Math.floor((Date.now() - since.getTime()) / 86400000))
  const caps = [
    { from: 1.2, to: 6.5, big: exhibition.title },
    { from: 7.5, to: 12.5, big: names() },
    { from: 13.5, to: 18.5, big: `hari ke-${days.toLocaleString('id-ID')}`, small: `sejak ${fmtLong(since)}` },
    {
      from: 19.5,
      to: 25,
      big: lanterns ? `${lanterns} harapan melayang di sini` : 'setiap sudutnya, cerita kita',
      small: lanterns ? null : 'museum kecil kita berdua',
    },
  ]
  const cap = caps.find((c) => el >= c.from && el < c.to)
  const ending = el >= TOUR_DURATION - 0.6
  const count = el < 0 ? Math.ceil(-el) : 0

  return (
    <div className={`tour ${el >= 0 ? 'tour--rolling' : ''}`} role="presentation">
      <div className="tour__bar tour__bar--top" />
      <div className="tour__bar tour__bar--bottom" />
      {count > 0 && (
        <div className="tour__count">
          <p className="tour__count-hint">Mulai rekam layarmu sekarang</p>
          <p key={count} className="tour__count-num">
            {count}
          </p>
        </div>
      )}
      {cap && !ending && (
        <div key={cap.from} className="tour__cap" style={{ '--len': `${cap.to - cap.from}s` }}>
          <p className="tour__cap-big">{cap.big}</p>
          {cap.small && <p className="tour__cap-small mono">{cap.small}</p>}
        </div>
      )}
      {ending && (
        <div className="tour__end" style={{ '--len': `${TOUR_END_HOLD + 0.6}s` }}>
          <p className="tour__end-eyebrow mono">{exhibition.title}</p>
          <p className="tour__end-names">{names()}</p>
          <p className="tour__end-line">terima kasih sudah berkunjung</p>
        </div>
      )}
      <button className="tour__stop" onClick={stopTour}>
        Selesai
      </button>
    </div>
  )
}

/** Panel lepas lampion + daftar harapan yang sudah melayang */
export function LanternPanel() {
  const open = useStore((s) => s.lanternOpen)
  const lanterns = useStore((s) => s.lanterns)
  const [text, setText] = useState('')
  if (!open) return null
  const close = () => store.set({ lanternOpen: false })
  const submit = (e) => {
    e.preventDefault()
    if (releaseLantern(text)) setText('')
  }
  return (
    <div className="modal lantern-modal" role="dialog" aria-modal="true" aria-label="Lepas lampion harapan" onClick={(e) => e.target === e.currentTarget && close()}>
      <form className="game-card game-card--narrow lantern-card" onSubmit={submit}>
        <button type="button" className="game-card__close icon-btn" onClick={close} aria-label="Tutup">
          <IconClose />
        </button>
        <p className="game-card__eyebrow mono">Lampion harapan</p>
        <h2 className="game-card__title">Tulis satu harapan</h2>
        <p className="game-card__note">Lampionmu naik dari tempatmu berdiri dan melayang di sana selamanya. Pasanganmu juga bisa membacanya.</p>
        <textarea
          className="lantern-card__input"
          value={text}
          onChange={(e) => setText(e.target.value.slice(0, LANTERN_TEXT_MAX))}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) submit(e)
          }}
          placeholder="Semoga kita…"
          rows={3}
          autoFocus
        />
        <div className="lantern-card__row">
          <span className="lantern-card__count mono">
            {text.length}/{LANTERN_TEXT_MAX}
          </span>
          <button className="btn btn--primary" type="submit" disabled={!text.trim()}>
            Lepas lampion
          </button>
        </div>
        {lanterns.length > 0 && (
          <div className="lantern-card__list">
            <p className="game-card__eyebrow mono">{lanterns.length} lampion melayang</p>
            <ul>
              {[...lanterns].reverse().map((l) => (
                <li key={l.id}>
                  <span className="lantern-card__wish">“{l.text}”</span>
                  <span className="lantern-card__by mono">{l.name}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </form>
    </div>
  )
}
