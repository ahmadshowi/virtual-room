import { useEffect, useRef } from 'react'
import { playUiClick, playChime } from '../../lib/audio'

/**
 * Mini arcade "Tangkap Hati". Urutan benda jatuh dibuat dari `seed`, jadi berdua mendapat
 * hujan hati yang persis sama — adil untuk adu skor. Koordinat logika 360 × 480.
 */
const W = 360
const H = 480
const BASKET_Y = H - 54
const CATCH_R = 38

const KINDS = [
  { icon: '💗', pts: 1, w: 62 },
  { icon: '💛', pts: 3, w: 10 },
  { icon: '🎁', pts: 5, w: 6 },
  { icon: '💔', pts: -5, w: 22 },
]

function mulberry32(a) {
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Daftar benda: { t (detik muncul), x, kind, v (px/detik) } — makin lama makin cepat & rapat */
function buildRain(seed, seconds) {
  const rnd = mulberry32(seed)
  const list = []
  const total = KINDS.reduce((a, k) => a + k.w, 0)
  let t = 0.2
  while (t < seconds - 0.8) {
    const p = t / seconds
    let r = rnd() * total
    let kind = 0
    while (r > KINDS[kind].w) r -= KINDS[kind++].w
    list.push({ t, x: 28 + rnd() * (W - 56), kind, v: 170 + p * 190 + rnd() * 60 })
    t += 0.55 - p * 0.3 + rnd() * 0.2
  }
  return list
}

export default function CatchCanvas({ seed, startAt, seconds, onScore }) {
  const canvasRef = useRef(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')
    const dpr = Math.min(2, window.devicePixelRatio || 1)
    canvas.width = W * dpr
    canvas.height = H * dpr
    ctx.scale(dpr, dpr)

    const rain = buildRain(seed, seconds)
    const caught = new Set()
    const pops = [] // teks +1 / -5 yang melayang
    let score = 0
    let bx = W / 2
    let target = W / 2
    const keys = { left: false, right: false }
    let raf = 0
    let last = performance.now()
    let ended = false

    const toLocal = (e) => {
      const r = canvas.getBoundingClientRect()
      return ((e.clientX - r.left) / r.width) * W
    }
    const onMove = (e) => {
      target = Math.max(24, Math.min(W - 24, toLocal(e)))
    }
    const onKey = (down) => (e) => {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') keys.left = down
      else if (e.code === 'ArrowRight' || e.code === 'KeyD') keys.right = down
      else return
      e.preventDefault()
    }
    const kd = onKey(true)
    const ku = onKey(false)
    canvas.addEventListener('pointermove', onMove)
    canvas.addEventListener('pointerdown', onMove)
    window.addEventListener('keydown', kd)
    window.addEventListener('keyup', ku)

    const frame = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      const el = (now - startAt) / 1000 // detik sejak mulai (negatif = hitung mundur)

      if (keys.left) target = Math.max(24, target - 420 * dt)
      if (keys.right) target = Math.min(W - 24, target + 420 * dt)
      bx += (target - bx) * Math.min(1, dt * 16)

      // latar
      const g = ctx.createLinearGradient(0, 0, 0, H)
      g.addColorStop(0, '#2a1830')
      g.addColorStop(1, '#5a2a45')
      ctx.fillStyle = g
      ctx.fillRect(0, 0, W, H)
      ctx.fillStyle = 'rgba(255,255,255,0.5)'
      for (let k = 0; k < 30; k++) {
        const sx = (k * 97) % W
        const sy = (k * 53 + now * 0.004 * ((k % 3) + 1)) % H
        ctx.fillRect(sx, sy, 1.5, 1.5)
      }

      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'

      if (el >= 0 && el < seconds) {
        for (let k = 0; k < rain.length; k++) {
          const it = rain[k]
          if (it.t > el) break
          if (caught.has(k)) continue
          const y = -20 + (el - it.t) * it.v
          if (y > H + 30) continue
          if (Math.abs(y - BASKET_Y) < 22 && Math.abs(it.x - bx) < CATCH_R) {
            caught.add(k)
            const pts = KINDS[it.kind].pts
            score = Math.max(0, score + pts)
            pops.push({ x: it.x, y: BASKET_Y - 20, text: pts > 0 ? `+${pts}` : `${pts}`, bad: pts < 0, t: now })
            if (pts < 0) playUiClick()
            else if (pts >= 3) playChime([783.99, 1046.5])
            onScore(score, false)
            continue
          }
          ctx.font = '30px system-ui, "Apple Color Emoji", "Segoe UI Emoji", sans-serif'
          ctx.fillText(KINDS[it.kind].icon, it.x, y)
        }
      }

      // keranjang
      ctx.font = '44px system-ui, "Apple Color Emoji", "Segoe UI Emoji", sans-serif'
      ctx.fillText('🧺', bx, BASKET_Y + 6)

      // angka melayang
      for (let k = pops.length - 1; k >= 0; k--) {
        const p = pops[k]
        const a = (now - p.t) / 700
        if (a >= 1) {
          pops.splice(k, 1)
          continue
        }
        ctx.globalAlpha = 1 - a
        ctx.fillStyle = p.bad ? '#ff8a8a' : '#ffe08a'
        ctx.font = '600 20px Inter, system-ui, sans-serif'
        ctx.fillText(p.text, p.x, p.y - a * 40)
        ctx.globalAlpha = 1
      }

      // bilah waktu + skor
      const left = Math.max(0, Math.min(1, 1 - el / seconds))
      ctx.fillStyle = 'rgba(255,255,255,0.15)'
      ctx.fillRect(14, 14, W - 28, 6)
      ctx.fillStyle = left < 0.2 ? '#ff7a8a' : '#ffd27a'
      ctx.fillRect(14, 14, (W - 28) * (el < 0 ? 1 : left), 6)
      ctx.fillStyle = '#fff'
      ctx.font = '600 22px Inter, system-ui, sans-serif'
      ctx.textAlign = 'left'
      ctx.fillText(String(score), 16, 40)
      ctx.textAlign = 'center'

      if (el < 0) {
        ctx.fillStyle = 'rgba(20,10,20,0.45)'
        ctx.fillRect(0, 0, W, H)
        ctx.fillStyle = '#fff'
        ctx.font = '600 84px "Cormorant Garamond", serif'
        ctx.fillText(String(Math.ceil(-el)), W / 2, H / 2)
        ctx.font = '500 14px Inter, system-ui, sans-serif'
        ctx.fillText('Siap-siap…', W / 2, H / 2 + 60)
      } else if (el >= seconds) {
        if (!ended) {
          ended = true
          onScore(score, true)
        }
        ctx.fillStyle = 'rgba(20,10,20,0.55)'
        ctx.fillRect(0, 0, W, H)
        ctx.fillStyle = '#fff'
        ctx.font = '600 40px "Cormorant Garamond", serif'
        ctx.fillText('Waktu habis!', W / 2, H / 2)
      }
      raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
    // Cadangan: kalau tab di latar belakang (rAF berhenti), tetap akhiri tepat waktu
    const endTimer = setTimeout(() => {
      if (ended) return
      ended = true
      onScore(score, true)
    }, Math.max(0, startAt + seconds * 1000 - performance.now() + 150))
    return () => {
      clearTimeout(endTimer)
      cancelAnimationFrame(raf)
      canvas.removeEventListener('pointermove', onMove)
      canvas.removeEventListener('pointerdown', onMove)
      window.removeEventListener('keydown', kd)
      window.removeEventListener('keyup', ku)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seed, startAt, seconds])

  return <canvas ref={canvasRef} className="catch__canvas" style={{ touchAction: 'none' }} />
}
