import { useEffect } from 'react'
import { store, useStore } from '../../store'
import { exhibition } from '../../data/exhibition'
import { initAudio } from '../../lib/audio'
import { playMusic } from '../../lib/music'
import { INTRO_DURATION } from '../../lib/introPath'

const fmtLong = (d) => d.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })

/**
 * Intro sinematik: layar "Ketuk untuk masuk" (sekaligus gestur yang dibutuhkan browser untuk
 * menyalakan musik), lalu kamera terbang menyusuri museum dengan teks pembuka.
 */
export default function IntroOverlay() {
  const started = useStore((s) => s.introStart !== null)
  const names = exhibition.people.map((p) => p.name).join(' & ')
  const since = new Date(exhibition.since)
  const days = Math.max(0, Math.floor((Date.now() - since.getTime()) / 86400000))

  const start = () => {
    initAudio()
    playMusic()
    store.set({ introStart: performance.now() })
  }
  const skip = () => store.set({ phase: 'menu' })

  // Keyboard: Enter/Spasi untuk mulai, Esc untuk melewati
  useEffect(() => {
    const onKey = (e) => {
      if (store.get().phase !== 'intro') return
      if (!started && (e.code === 'Enter' || e.code === 'Space')) start()
      else if (started && (e.code === 'Escape' || e.code === 'Enter' || e.code === 'Space')) skip()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  if (!started) {
    return (
      <div className="intro intro--splash" onClick={start}>
        <div className="intro__splash">
          <p className="intro__eyebrow mono">sebuah pameran kecil</p>
          <h1 className="intro__title">{exhibition.title}</h1>
          <p className="intro__names">{names}</p>
          <button className="intro__enter" onClick={start} autoFocus>
            Ketuk untuk masuk
          </button>
          <p className="intro__hint">nyalakan suara untuk pengalaman terbaik</p>
        </div>
      </div>
    )
  }

  return (
    <div className="intro intro--playing" style={{ '--dur': `${INTRO_DURATION}s` }}>
      <div className="intro__bar intro__bar--top" />
      <div className="intro__bar intro__bar--bottom" />
      <div className="intro__captions">
        <p className="intro__cap intro__cap--1">{exhibition.title}</p>
        <p className="intro__cap intro__cap--2">{names}</p>
        <p className="intro__cap intro__cap--3">
          sejak {fmtLong(since)}
          <span className="mono">hari ke-{days.toLocaleString('id-ID')}</span>
        </p>
      </div>
      <button className="intro__skip" onClick={skip}>
        Lewati
      </button>
    </div>
  )
}
