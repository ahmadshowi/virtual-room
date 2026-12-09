import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { WALL_HEIGHT } from '../data/museumLayout'

/**
 * Setelah peti dibuka, aula utama berubah jadi pesta kecil: untaian lampu tumbler berkelip
 * melintang di bawah plafon dan kelopak bunga yang turun pelan. Muncul juga di layar pasangan
 * (status peti ikut progres bersama).
 */
const STRANDS = [-9.5, -6.5, -3.5, 0, 3.5, 6.5, 9.5] // posisi z tiap untaian
const BULBS = 24 // bola lampu per untaian
const SPAN = 5.75 // untaian dari x = -SPAN sampai SPAN (aula: -6..6)
const TOP = WALL_HEIGHT - 0.22
const SAG = 0.6
const PETALS = 150

const _m = new THREE.Matrix4()
const _q = new THREE.Quaternion()
const _e = new THREE.Euler()
const _p = new THREE.Vector3()
const _s = new THREE.Vector3(1, 1, 1)
const _c = new THREE.Color()
const WARM = new THREE.Color('#ffd79a')
const PINK = new THREE.Color('#ffb3c7')

/** Titik pada untaian (lengkung tali): u 0..1 */
const strandPoint = (u, z, out) => out.set(-SPAN + u * SPAN * 2, TOP - Math.sin(u * Math.PI) * SAG, z)

export default function Celebration() {
  return (
    <group>
      <FairyLights />
      <Petals />
    </group>
  )
}

function FairyLights() {
  const bulbs = useRef()
  const res = useMemo(() => {
    const wirePts = []
    for (const z of STRANDS) {
      for (let i = 0; i < 40; i++) {
        wirePts.push(strandPoint(i / 40, z, new THREE.Vector3()), strandPoint((i + 1) / 40, z, new THREE.Vector3()))
      }
    }
    return {
      wire: new THREE.BufferGeometry().setFromPoints(wirePts),
      wireMat: new THREE.LineBasicMaterial({ color: '#3b2f25' }),
      bulb: new THREE.SphereGeometry(0.038, 8, 6),
      bulbMat: new THREE.MeshBasicMaterial({ toneMapped: false }),
      phase: Array.from({ length: STRANDS.length * BULBS }, () => Math.random() * Math.PI * 2),
    }
  }, [])
  useEffect(() => () => [res.wire, res.wireMat, res.bulb, res.bulbMat].forEach((v) => v.dispose()), [res])

  useEffect(() => {
    let k = 0
    for (const z of STRANDS) {
      for (let i = 0; i < BULBS; i++) {
        strandPoint((i + 0.5) / BULBS, z, _p)
        _p.y -= 0.05
        _m.makeTranslation(_p.x, _p.y, _p.z)
        bulbs.current.setMatrixAt(k, _m)
        bulbs.current.setColorAt(k, WARM)
        k++
      }
    }
    bulbs.current.instanceMatrix.needsUpdate = true
  }, [])

  // Berkelip pelan, seperti lampu tumbler
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    const n = STRANDS.length * BULBS
    for (let k = 0; k < n; k++) {
      const v = 0.55 + 0.45 * Math.sin(t * 1.6 + res.phase[k]) ** 2
      bulbs.current.setColorAt(k, _c.copy(k % 5 === 0 ? PINK : WARM).multiplyScalar(v))
    }
    bulbs.current.instanceColor.needsUpdate = true
  })

  return (
    <group>
      <lineSegments geometry={res.wire} material={res.wireMat} />
      <instancedMesh ref={bulbs} args={[res.bulb, res.bulbMat, STRANDS.length * BULBS]} frustumCulled={false} />
    </group>
  )
}

function Petals() {
  const mesh = useRef()
  const res = useMemo(() => {
    const geo = new THREE.PlaneGeometry(0.07, 0.05)
    const mat = new THREE.MeshStandardMaterial({ color: '#f5a3b8', roughness: 0.8, side: THREE.DoubleSide })
    const items = Array.from({ length: PETALS }, () => ({
      x: (Math.random() - 0.5) * 11,
      y: Math.random() * TOP,
      z: (Math.random() - 0.5) * 22,
      v: 0.22 + Math.random() * 0.2,
      spin: (Math.random() - 0.5) * 3,
      ph: Math.random() * Math.PI * 2,
      tint: Math.random(),
    }))
    return { geo, mat, items }
  }, [])
  useEffect(() => () => (res.geo.dispose(), res.mat.dispose()), [res])

  useEffect(() => {
    res.items.forEach((it, i) => mesh.current.setColorAt(i, _c.copy(PINK).lerp(new THREE.Color('#ffffff'), it.tint * 0.5)))
    mesh.current.instanceColor.needsUpdate = true
  }, [res])

  useFrame(({ clock, camera }, dt) => {
    const t = clock.elapsedTime
    const step = Math.min(dt, 0.05)
    const cam = camera.position
    res.items.forEach((it, i) => {
      it.y -= it.v * step
      if (it.y < 0.015) {
        // Sampai di lantai → muncul lagi di atas
        it.y = TOP - Math.random() * 0.4
        it.x = (Math.random() - 0.5) * 11
        it.z = (Math.random() - 0.5) * 22
      }
      _p.set(it.x + Math.sin(t * 0.8 + it.ph) * 0.35, it.y, it.z + Math.cos(t * 0.6 + it.ph) * 0.2)
      _e.set(t * it.spin + it.ph, t * it.spin * 0.7, Math.sin(t + it.ph))
      // Kelopak yang lewat tepat di depan lensa disembunyikan (terlihat raksasa)
      _s.setScalar(_p.distanceToSquared(cam) < 0.5 ? 0 : 1)
      _m.compose(_p, _q.setFromEuler(_e), _s)
      mesh.current.setMatrixAt(i, _m)
    })
    mesh.current.instanceMatrix.needsUpdate = true
  })

  return <instancedMesh ref={mesh} args={[res.geo, res.mat, PETALS]} frustumCulled={false} />
}
