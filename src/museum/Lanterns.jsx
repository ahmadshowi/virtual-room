import { useEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { Html } from '@react-three/drei'
import { radialTexture } from '../lib/geometry'
import { playerState } from '../lib/playerState'
import { riseProgress } from '../lib/lanterns'
import { useStore } from '../store'

/**
 * Lampion harapan yang melayang di dekat plafon (data: lib/lanterns.js). Lampion baru naik pelan
 * dari tempat dilepas. Berdiri di bawah sebuah lampion → harapannya muncul sebagai label.
 */
const START_Y = 1.05
// Tulisan harapan muncul untuk lampion yang ada di depan karakter, tidak terlalu dekat (supaya
// tidak tepat di atas kepala, di luar layar) dan tidak terlalu jauh
const READ_MIN = 0.8
const READ_MAX = 5.5

const easeOut = (t) => 1 - Math.pow(1 - t, 3)

export default function Lanterns() {
  const lanterns = useStore((s) => s.lanterns)
  const touring = useStore((s) => !!s.tour)
  const shared = useMemo(() => {
    // Profil lampion kertas: menggembung di tengah, terbuka di bawah
    const pts = []
    for (let i = 0; i <= 12; i++) {
      const t = i / 12
      pts.push(new THREE.Vector2(0.09 + Math.sin(t * Math.PI) * 0.1 + t * 0.02, t * 0.4 - 0.2))
    }
    const paper = new THREE.LatheGeometry(pts, 20)
    return {
      paper,
      rim: new THREE.TorusGeometry(0.105, 0.008, 6, 20),
      flame: new THREE.SphereGeometry(0.035, 10, 8),
      plane: new THREE.PlaneGeometry(1, 1),
      paperMat: new THREE.MeshStandardMaterial({
        color: '#ff9f55',
        emissive: '#ff7424',
        emissiveIntensity: 1.05,
        roughness: 0.9,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.94,
      }),
      rimMat: new THREE.MeshStandardMaterial({ color: '#6b3d1f', roughness: 0.7 }),
      flameMat: new THREE.MeshBasicMaterial({ color: '#fff1c9', toneMapped: false }),
      glowMat: new THREE.MeshBasicMaterial({
        map: radialTexture({ inner: 'rgba(255,170,90,0.85)', outer: 'rgba(255,120,40,0)' }),
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        toneMapped: false,
      }),
    }
  }, [])
  useEffect(() => () => Object.values(shared).forEach((v) => (v.map?.dispose(), v.dispose?.())), [shared])

  const refs = useRef({})
  const [near, setNear] = useState(null)
  const timer = useRef(0)

  useFrame((state, dt) => {
    const t = state.clock.elapsedTime
    const now = performance.now()
    for (const l of lanterns) {
      const g = refs.current[l.id]
      if (!g) continue
      const seed = l.ts % 997
      const k = easeOut(riseProgress(l, now))
      const bob = Math.sin(t * 0.7 + seed) * 0.06 * k
      // Saat naik sedikit berayun, lalu melayang pelan
      g.position.set(
        l.x + Math.sin(t * 0.35 + seed) * 0.08 + Math.sin(t * 2.2 + seed) * 0.04 * (1 - k),
        START_Y + (l.h - START_Y) * k + bob,
        l.z + Math.cos(t * 0.3 + seed) * 0.08,
      )
      // Terlalu dekat kamera → sembunyikan (kalau tidak, menutupi layar sebagai bola raksasa)
      g.visible = g.position.distanceTo(state.camera.position) > 1.1
      g.rotation.y = t * 0.15 + seed
      g.rotation.z = Math.sin(t * 0.9 + seed) * 0.05
      const glow = g.children[3]
      if (glow) {
        const f = 1 + Math.sin(t * 7 + seed) * 0.04 + Math.sin(t * 13 + seed * 2) * 0.03
        glow.scale.setScalar(0.95 * f)
        glow.quaternion.copy(state.camera.quaternion)
      }
    }
    // Lampion terdekat di atas kepala → tampilkan harapannya
    timer.current -= dt
    if (timer.current > 0) return
    timer.current = 0.2
    let best = null
    let bestD = READ_MAX
    const p = playerState.position
    const f = playerState.viewDir
    for (const l of lanterns) {
      const dx = l.x - p.x
      const dz = l.z - p.z
      const d = Math.hypot(dx, dz)
      if (d < READ_MIN || d > bestD || (dx * f.x + dz * f.z) / d < 0.75) continue
      bestD = d
      best = l.id
    }
    if (best !== near) setNear(best)
  })

  const nearL = near && lanterns.find((l) => l.id === near)

  return (
    <group>
      {lanterns.map((l) => (
        <group key={l.id} ref={(g) => (g ? (refs.current[l.id] = g) : delete refs.current[l.id])} position={[l.x, l.h, l.z]}>
          <mesh geometry={shared.paper} material={shared.paperMat} />
          <mesh geometry={shared.rim} material={shared.rimMat} position={[0, -0.2, 0]} rotation-x={Math.PI / 2} />
          <mesh geometry={shared.flame} material={shared.flameMat} position={[0, -0.12, 0]} />
          <mesh geometry={shared.plane} material={shared.glowMat} />
        </group>
      ))}
      {nearL && !touring && (
        <Html position={[nearL.x, nearL.h - 0.55, nearL.z]} center zIndexRange={[20, 0]} style={{ pointerEvents: 'none' }}>
          <div className="lantern-label">
            <p className="lantern-label__text">“{nearL.text}”</p>
            <p className="lantern-label__by mono">lampion {nearL.name}</p>
          </div>
        </Html>
      )}
    </group>
  )
}
