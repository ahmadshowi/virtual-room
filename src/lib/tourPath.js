import * as THREE from 'three'
import { store } from '../store'

/**
 * Tur sinematik ("Mode rekam"): kamera terbang mengelilingi seluruh museum — aula, galeri barat,
 * galeri timur — lalu naik ke lampion di plafon. Pas untuk direkam layar jadi konten.
 * Titik-titik dipilih supaya jalurnya lewat pintu (z -2..2 di x = ±6) dan tidak menembus dinding.
 */
export const TOUR_DURATION = 30 // detik
export const TOUR_END_HOLD = 3.5 // detik kartu penutup sebelum kembali bermain

const v = (x, y, z) => new THREE.Vector3(x, y, z)
const KEYS = [
  // [posisi kamera, titik pandang]
  [v(0, 3.9, 11.2), v(0, 1.4, 0)], // pintu masuk, melihat seluruh aula
  [v(0, 2.3, 4.8), v(0, 1.0, 0)], // mendekati peti
  [v(-2.4, 2.0, 0.4), v(-10, 1.6, -0.3)], // menoleh ke galeri barat, lurus lewat pintu
  [v(-8.0, 1.8, 0.6), v(-12, 1.6, 6)], // masuk galeri barat
  [v(-9.6, 1.9, 6.0), v(-15.6, 1.5, 9.4)], // pohon harapan
  [v(-14.6, 2.0, 4.0), v(-14, 1.6, -4)], // memutari dinding pamer
  [v(-13.6, 1.9, -6.4), v(-9.4, 1.2, -9)], // booth Seberapa Sinkron
  [v(-7.6, 2.0, 0.0), v(-1, 1.6, -3)], // kembali lewat pintu
  [v(-1.6, 2.1, -5.6), v(0, 1.9, -11.8)], // foto besar & garis waktu
  [v(3.0, 1.9, -1.0), v(9, 1.5, -1)], // menoleh ke galeri timur
  [v(8.6, 1.9, -0.6), v(9.4, 1.3, -9)], // kuda-kuda lukis
  [v(10.0, 1.9, 5.4), v(15.4, 1.0, 9.7)], // meja kenangan
  [v(7.3, 2.1, 0.6), v(0, 1.4, 0)], // kembali ke aula
  [v(0, 2.5, 4.4), v(0, 1.2, 0)], // peti
  [v(0, 2.9, 10.6), v(0, 2.9, -4)], // mundur ke pintu masuk, menatap aula & lampion
]

const camPath = new THREE.CatmullRomCurve3(KEYS.map((k) => k[0]), false, 'centripetal')
const lookPath = new THREE.CatmullRomCurve3(KEYS.map((k) => k[1]), false, 'centripetal')

// Pelan di awal & akhir saja, sisanya kecepatan rata
const ease = (t) => {
  const a = 0.08
  if (t < a) return (t * t) / (2 * a * (1 - a))
  if (t > 1 - a) return 1 - ((1 - t) * (1 - t)) / (2 * a * (1 - a))
  return (t - a / 2) / (1 - a)
}

/** Pose kamera pada waktu t (0..1) */
export function tourPose(t, outPos, outLook) {
  const e = ease(THREE.MathUtils.clamp(t, 0, 1))
  camPath.getPointAt(e, outPos)
  lookPath.getPointAt(e, outLook)
}

export function startTour() {
  document.exitPointerLock?.()
  // 3 detik hitung mundur dulu, supaya sempat mulai rekam layar
  store.set({ tour: { start: performance.now() + 3000 }, seated: false, chatOpen: false, settingsOpen: false, lanternOpen: false })
}

export function stopTour() {
  store.set({ tour: null })
}

/** Detik sejak tur dimulai */
export const tourElapsed = () => {
  const t = store.get().tour
  return t ? (performance.now() - t.start) / 1000 : 0
}
