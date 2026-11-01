import * as THREE from 'three'
import { spawn } from '../data/museumLayout'

/**
 * Jalur kamera intro sinematik: menyusuri aula, mengintip galeri barat & timur, melewati peti,
 * lalu berakhir tepat di posisi kamera tiket (agar peralihan ke menu mulus).
 */
export const INTRO_DURATION = 12 // detik

// Pose akhir = kamera menu di Player.jsx (tanpa goyangan "handheld")
const END_POS = new THREE.Vector3(spawn.x + 0.45, 1.45, spawn.z - 4.4)
const END_LOOK = new THREE.Vector3(spawn.x + 1.7, 1.2, spawn.z)

const camPath = new THREE.CatmullRomCurve3(
  [
    new THREE.Vector3(0, 3.6, 10.8),
    new THREE.Vector3(-2.6, 2.6, 5.5),
    new THREE.Vector3(-4.6, 2.1, 0.6),
    new THREE.Vector3(-2.2, 1.9, -4.6),
    new THREE.Vector3(2.6, 2.0, -4.4),
    new THREE.Vector3(4.4, 2.0, 0.4),
    new THREE.Vector3(2.4, 1.7, 2.6),
    END_POS,
  ],
  false,
  'centripetal',
)
const lookPath = new THREE.CatmullRomCurve3(
  [
    new THREE.Vector3(0, 1.8, 0),
    new THREE.Vector3(-8, 1.8, 0),
    new THREE.Vector3(-12, 1.7, 0),
    new THREE.Vector3(0, 1.4, 0),
    new THREE.Vector3(12, 1.7, 0),
    new THREE.Vector3(8, 1.6, 2),
    new THREE.Vector3(1.2, 1.2, 6.5),
    END_LOOK,
  ],
  false,
  'centripetal',
)

const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)

/** Pose kamera pada waktu t (0..1) */
export function introPose(t, outPos, outLook) {
  const e = ease(THREE.MathUtils.clamp(t, 0, 1))
  camPath.getPointAt(e, outPos)
  lookPath.getPointAt(e, outLook)
}
