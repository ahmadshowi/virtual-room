import { Suspense, useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { Text, useTexture } from '@react-three/drei'
import { challenges } from '../data/challenges'
import { gameProps, WALL_HEIGHT } from '../data/museumLayout'
import { photos } from '../data/photos'
import { radialTexture } from '../lib/geometry'
import { taskList, allDone } from '../lib/progress'
import { useStore } from '../store'
import { FONT_DISPLAY, FONT_BODY } from '../components/gallery/galleryShared'

/**
 * Objek tantangan: amplop tersembunyi, kios kuis, papan puzzle, dan peti harta karun
 * di atas tiang. Semua geometri/material dibuat sekali dan dipakai bersama.
 */
export default function ChallengeProps() {
  const shared = useShared()
  return (
    <group>
      {challenges.envelopes.items.map((e) => (
        <Envelope key={e.id} item={e} shared={shared} />
      ))}
      <QuizKiosk shared={shared} />
      <Suspense fallback={null}>
        <PuzzleEasel shared={shared} />
      </Suspense>
      <Suspense fallback={null}>
        <TimelineTable shared={shared} />
      </Suspense>
      <TreasureChest shared={shared} />
    </group>
  )
}

function useShared() {
  const shared = useMemo(() => {
    const glowTex = radialTexture({ inner: 'rgba(255,220,150,1)', outer: 'rgba(255,200,120,0)' })
    // Amplop: badan + tutup segitiga + segel hati
    const flap = new THREE.Shape()
    flap.moveTo(-0.13, 0.085)
    flap.lineTo(0.13, 0.085)
    flap.lineTo(0, -0.01)
    flap.closePath()
    const heart = new THREE.Shape()
    heart.moveTo(0, -0.018)
    heart.bezierCurveTo(-0.03, 0.005, -0.02, 0.03, 0, 0.016)
    heart.bezierCurveTo(0.02, 0.03, 0.03, 0.005, 0, -0.018)
    return {
      geos: {
        envBody: new THREE.BoxGeometry(0.26, 0.17, 0.012),
        envFlap: new THREE.ShapeGeometry(flap),
        heart: new THREE.ShapeGeometry(heart),
        plane: new THREE.PlaneGeometry(1, 1),
        box: new THREE.BoxGeometry(1, 1, 1),
        cyl: new THREE.CylinderGeometry(1, 1, 1, 40),
        // Tutup peti: setengah silinder, poros di tepi belakang
        lid: new THREE.CylinderGeometry(0.21, 0.21, 0.62, 32, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateX(-Math.PI / 2).translate(0, 0, 0.21),
        gem: new THREE.OctahedronGeometry(0.035, 0),
        cone: new THREE.CylinderGeometry(0.35, 0.95, 1, 40, 1, true).translate(0, -0.5, 0),
      },
      mats: {
        paper: new THREE.MeshStandardMaterial({ color: '#f7e9da', roughness: 0.8, emissive: '#ffe2c0', emissiveIntensity: 0.35 }),
        flap: new THREE.MeshStandardMaterial({ color: '#efd6c0', roughness: 0.8, emissive: '#ffd9b0', emissiveIntensity: 0.3, side: THREE.DoubleSide }),
        seal: new THREE.MeshStandardMaterial({ color: '#c0392b', roughness: 0.4, emissive: '#7a1010', emissiveIntensity: 0.5, side: THREE.DoubleSide }),
        glow: new THREE.MeshBasicMaterial({ map: glowTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }),
        wood: new THREE.MeshStandardMaterial({ color: '#6b3f22', roughness: 0.6 }),
        woodDark: new THREE.MeshStandardMaterial({ color: '#3d2414', roughness: 0.7 }),
        gold: new THREE.MeshStandardMaterial({ color: '#d9a948', roughness: 0.25, metalness: 0.9, emissive: '#5a3a00', emissiveIntensity: 0.25 }),
        marble: new THREE.MeshStandardMaterial({ color: '#efebe5', roughness: 0.35 }),
        sign: new THREE.MeshStandardMaterial({ color: '#2a2622', roughness: 0.6 }),
        board: new THREE.MeshStandardMaterial({ color: '#f3efe8', roughness: 0.9 }),
        gemOff: new THREE.MeshStandardMaterial({ color: '#5b5650', roughness: 0.3, metalness: 0.4 }),
        gemOn: new THREE.MeshStandardMaterial({ color: '#ffd27a', roughness: 0.2, emissive: '#ffb84a', emissiveIntensity: 1.6, toneMapped: false }),
        inner: new THREE.MeshBasicMaterial({ color: '#ffe6a8', toneMapped: false }),
        beam: new THREE.MeshBasicMaterial({
          map: beamTexture(),
          transparent: true,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
          side: THREE.DoubleSide,
          toneMapped: false,
        }),
      },
    }
  }, [])
  useEffect(
    () => () => {
      Object.values(shared.geos).forEach((g) => g.dispose())
      Object.values(shared.mats).forEach((m) => {
        m.map?.dispose()
        m.dispose()
      })
    },
    [shared],
  )
  return shared
}

/** Gradien vertikal untuk sorot cahaya (terang di atas, pudar ke bawah) */
function beamTexture() {
  const c = document.createElement('canvas')
  c.width = 4
  c.height = 128
  const ctx = c.getContext('2d')
  const g = ctx.createLinearGradient(0, 0, 0, 128)
  g.addColorStop(0, 'rgba(255,225,170,0.0)')
  g.addColorStop(0.15, 'rgba(255,225,170,0.22)')
  g.addColorStop(1, 'rgba(255,225,170,0.05)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 4, 128)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}

// ------------------------------------------------------------------ amplop
function Envelope({ item, shared }) {
  const taken = useStore((s) => s.progress.envelopes.includes(item.id))
  const near = useStore((s) => s.nearbyThing === item.id)
  const ref = useRef()
  const glow = useRef()
  const phase = useMemo(() => Math.random() * Math.PI * 2, [])
  const vanish = useRef(taken ? 1 : 0)

  useFrame((state, dt) => {
    const g = ref.current
    if (!g) return
    const t = state.clock.elapsedTime + phase
    vanish.current = taken ? Math.min(1, vanish.current + dt * 2.5) : 0
    const v = vanish.current
    g.visible = v < 1
    if (!g.visible) return
    g.position.y = item.position[1] + Math.sin(t * 1.8) * 0.04 + v * 0.6
    g.rotation.y = t * 0.8
    const sc = (near ? 1.15 : 1) * (1 + v * 0.6)
    g.scale.setScalar(sc * (1 - v * 0.7))
    glow.current.material.opacity = (0.55 + Math.sin(t * 3) * 0.2) * (1 - v)
  })

  return (
    <group position={[item.position[0], 0, item.position[2]]}>
      <group ref={ref}>
        <mesh geometry={shared.geos.envBody} material={shared.mats.paper} />
        <mesh geometry={shared.geos.envFlap} material={shared.mats.flap} position-z={0.007} />
        <mesh geometry={shared.geos.envFlap} material={shared.mats.flap} position-z={-0.007} rotation-y={Math.PI} />
        <mesh geometry={shared.geos.heart} material={shared.mats.seal} position={[0, 0.005, 0.009]} />
        <mesh geometry={shared.geos.heart} material={shared.mats.seal} position={[0, 0.005, -0.009]} rotation-y={Math.PI} />
        <sprite ref={glow} scale={[0.7, 0.7, 1]}>
          <spriteMaterial map={shared.mats.glow.map} transparent depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
        </sprite>
      </group>
    </group>
  )
}

// ------------------------------------------------------------------ penanda status di atas objek
function StatusMarker({ done, y, shared }) {
  const ref = useRef()
  useFrame((state) => {
    if (ref.current) ref.current.position.y = y + Math.sin(state.clock.elapsedTime * 2) * 0.05
  })
  return (
    <group ref={ref} position-y={y}>
      <Text font={FONT_DISPLAY} fontSize={0.32} color={done ? '#7fd18b' : '#ffd27a'} anchorX="center" anchorY="middle" outlineWidth={0.012} outlineColor="#1a1714">
        {done ? '✓' : '!'}
      </Text>
      <sprite scale={[0.9, 0.9, 1]}>
        <spriteMaterial map={shared.mats.glow.map} transparent opacity={done ? 0.15 : 0.35} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
      </sprite>
    </group>
  )
}

// ------------------------------------------------------------------ kios kuis
function QuizKiosk({ shared }) {
  const p = gameProps.quiz
  const done = useStore((s) => s.progress.quiz)
  const { box } = shared.geos
  const { woodDark, gold, sign, board } = shared.mats
  return (
    <group position={[p.x, 0, p.z]} rotation-y={p.rotY}>
      {/* tiang & meja miring */}
      <mesh geometry={box} material={woodDark} scale={[0.5, 0.06, 0.4]} position-y={0.03} castShadow />
      <mesh geometry={box} material={woodDark} scale={[0.14, 1.0, 0.14]} position-y={0.55} castShadow />
      <mesh geometry={box} material={woodDark} scale={[0.7, 0.04, 0.48]} position={[0, 1.08, 0.02]} rotation-x={-0.45} castShadow />
      <mesh geometry={box} material={board} scale={[0.62, 0.005, 0.4]} position={[0, 1.105, 0.03]} rotation-x={-0.45} />
      {/* papan nama di belakang */}
      <mesh geometry={box} material={gold} scale={[0.05, 1.5, 0.05]} position={[0, 0.75, -0.24]} />
      <mesh geometry={box} material={sign} scale={[0.9, 0.42, 0.04]} position={[0, 1.72, -0.24]} castShadow />
      <Text font={FONT_DISPLAY} fontSize={0.17} color="#f3e3c3" anchorX="center" anchorY="middle" position={[0, 1.75, -0.215]}>
        Kuis
      </Text>
      <Text font={FONT_BODY} fontSize={0.04} letterSpacing={0.1} color="#c9b48a" anchorX="center" anchorY="middle" position={[0, 1.6, -0.215]}>
        SEBERAPA KENAL KITA?
      </Text>
      <StatusMarker done={done} y={2.3} shared={shared} />
    </group>
  )
}

// ------------------------------------------------------------------ papan puzzle (easel)
function PuzzleEasel({ shared }) {
  const p = gameProps.puzzle
  const done = useStore((s) => s.progress.puzzle)
  const photo = photos.find((ph) => ph.id === challenges.puzzle.photoId) ?? photos[0]
  const tex = useTexture(photo.thumb || photo.src)
  const grid = challenges.puzzle.grid
  const [pw, ph] = photo.size[0] >= photo.size[1] ? [0.9, (0.9 * photo.size[1]) / photo.size[0]] : [(0.9 * photo.size[0]) / photo.size[1], 0.9]

  // Kepingan foto teracak (atau tersusun bila sudah selesai)
  const tiles = useMemo(() => {
    tex.colorSpace = THREE.SRGBColorSpace
    const order = [...Array(grid * grid).keys()]
    if (!done) for (let i = order.length - 1; i > 0; i--) {
      const j = (i * 7 + 3) % (i + 1)
      ;[order[i], order[j]] = [order[j], order[i]]
    }
    return order.map((src, i) => {
      const t = tex.clone()
      t.repeat.set(1 / grid, 1 / grid)
      t.offset.set((src % grid) / grid, 1 - (Math.floor(src / grid) + 1) / grid)
      t.needsUpdate = true
      return { i, mat: new THREE.MeshStandardMaterial({ map: t, roughness: 0.6, emissiveMap: t, emissive: '#ffffff', emissiveIntensity: 0.12 }) }
    })
  }, [tex, grid, done])
  useEffect(
    () => () =>
      tiles.forEach((t) => {
        t.mat.map.dispose()
        t.mat.dispose()
      }),
    [tiles],
  )

  const { box } = shared.geos
  const { wood, sign, board } = shared.mats
  const tw = pw / grid
  const th = ph / grid
  const cy = 1.25
  return (
    <group position={[p.x, 0, p.z]} rotation-y={p.rotY}>
      {/* kaki easel */}
      <mesh geometry={box} material={wood} scale={[0.04, 1.9, 0.04]} position={[-0.42, 0.93, 0.05]} rotation-z={-0.12} castShadow />
      <mesh geometry={box} material={wood} scale={[0.04, 1.9, 0.04]} position={[0.42, 0.93, 0.05]} rotation-z={0.12} castShadow />
      <mesh geometry={box} material={wood} scale={[0.04, 1.8, 0.04]} position={[0, 0.88, -0.3]} rotation-x={-0.3} castShadow />
      <mesh geometry={box} material={wood} scale={[1.0, 0.05, 0.08]} position={[0, cy - ph / 2 - 0.06, 0.06]} castShadow />
      {/* papan & kepingan */}
      <mesh geometry={box} material={board} scale={[pw + 0.08, ph + 0.08, 0.03]} position={[0, cy, 0.02]} castShadow />
      {tiles.map((t) => (
        <mesh
          key={t.i}
          geometry={shared.geos.plane}
          material={t.mat}
          scale={[tw - 0.008, th - 0.008, 1]}
          position={[-pw / 2 + tw * ((t.i % grid) + 0.5), cy + ph / 2 - th * (Math.floor(t.i / grid) + 0.5), 0.04]}
        />
      ))}
      <mesh geometry={box} material={sign} scale={[0.7, 0.16, 0.03]} position={[0, cy + ph / 2 + 0.16, 0.03]} />
      <Text font={FONT_DISPLAY} fontSize={0.09} color="#f3e3c3" anchorX="center" anchorY="middle" position={[0, cy + ph / 2 + 0.165, 0.05]}>
        Puzzle Kenangan
      </Text>
      <StatusMarker done={done} y={cy + ph / 2 + 0.75} shared={shared} />
    </group>
  )
}

// ------------------------------------------------------------------ meja garis waktu
/** Urutan acak tetap (deterministik) supaya polaroid di meja tidak berpindah tiap render */
function scrambled(n) {
  const order = [...Array(n).keys()]
  for (let i = order.length - 1; i > 0; i--) {
    const j = (i * 5 + 2) % (i + 1)
    ;[order[i], order[j]] = [order[j], order[i]]
  }
  if (order.every((v, i) => v === i)) order.reverse()
  return order
}

function TimelineTable({ shared }) {
  const p = gameProps.timeline
  const done = useStore((s) => s.progress.timeline)
  const items = challenges.timeline.items
  const list = items.map((it) => photos.find((ph) => ph.id === it.photoId) ?? photos[0])
  const texes = useTexture(list.map((ph) => ph.thumb || ph.src))
  const mats = useMemo(
    () =>
      texes.map((t) => {
        t.colorSpace = THREE.SRGBColorSpace
        return new THREE.MeshStandardMaterial({ map: t, roughness: 0.7, emissiveMap: t, emissive: '#ffffff', emissiveIntensity: 0.1 })
      }),
    [texes],
  )
  useEffect(() => () => mats.forEach((m) => m.dispose()), [mats])
  const order = useMemo(() => (done ? [...items.keys()] : scrambled(items.length)), [done, items])

  const { box, plane } = shared.geos
  const { woodDark, gold, sign, board } = shared.mats
  const top = 0.92
  const n = items.length
  const span = Math.min(1.5, n * 0.3)
  const step = span / n
  const pw = step * 0.78
  return (
    <group position={[p.x, 0, p.z]} rotation-y={p.rotY}>
      {/* meja pajang rendah: kaki, permukaan, lis emas */}
      {[-1, 1].map((sx) =>
        [-1, 1].map((sz) => <mesh key={`${sx}${sz}`} geometry={box} material={woodDark} scale={[0.05, top, 0.05]} position={[sx * (p.w / 2 - 0.08), top / 2, sz * (p.d / 2 - 0.08)]} castShadow />),
      )}
      <mesh geometry={box} material={woodDark} scale={[p.w, 0.05, p.d]} position-y={top} castShadow receiveShadow />
      <mesh geometry={box} material={gold} scale={[p.w + 0.01, 0.012, p.d + 0.01]} position-y={top - 0.03} />
      {/* garis waktu: benang emas tipis dengan titik di bawah tiap foto */}
      <mesh geometry={box} material={gold} scale={[span, 0.004, 0.006]} position={[0, top + 0.03, 0.17]} />
      {/* polaroid miring di atas meja */}
      {order.map((src, i) => {
        const x = -span / 2 + step * (i + 0.5)
        const tilt = done ? 0 : ((i * 37) % 7) / 7 - 0.45
        return (
          <group key={i} position={[x, top + 0.03, -0.02]} rotation={[-Math.PI / 2 + 0.18, 0, tilt * 0.25]}>
            <mesh geometry={box} material={board} scale={[pw + 0.03, pw * 1.33 + 0.07, 0.006]} position-y={-0.015} castShadow />
            <mesh geometry={plane} material={mats[src]} scale={[pw, pw * 1.33, 1]} position-z={0.004} />
          </group>
        )
      })}
      {/* papan nama berdiri di belakang */}
      <mesh geometry={box} material={sign} scale={[0.86, 0.2, 0.03]} position={[0, top + 0.2, -p.d / 2 + 0.04]} rotation-x={-0.12} castShadow />
      <Text font={FONT_DISPLAY} fontSize={0.085} color="#f3e3c3" anchorX="center" anchorY="middle" position={[0, top + 0.215, -p.d / 2 + 0.06]} rotation-x={-0.12}>
        Garis Waktu
      </Text>
      <Text font={FONT_BODY} fontSize={0.026} letterSpacing={0.12} color="#c9b48a" anchorX="center" anchorY="middle" position={[0, top + 0.145, -p.d / 2 + 0.06]} rotation-x={-0.12}>
        MANA YANG DULUAN?
      </Text>
      <StatusMarker done={done} y={top + 0.95} shared={shared} />
    </group>
  )
}

// ------------------------------------------------------------------ peti harta karun
function TreasureChest({ shared }) {
  const p = gameProps.chest
  const progress = useStore((s) => s.progress)
  const opening = useStore((s) => s.activeGame === 'chest' && s.chestStage && s.chestStage !== 'lock')
  const near = useStore((s) => s.nearbyThing === 'chest')
  const tasks = taskList(progress)
  const unlocked = allDone(progress)
  const open = opening || progress.chestOpened

  const lid = useRef()
  const glow = useRef()
  const beam = useRef()
  const inner = useRef()
  const sparkles = useRef()
  const lidAngle = useRef(open ? -1.9 : 0)

  // Partikel kilau di sekitar peti
  const sparkGeo = useMemo(() => {
    const n = 40
    const pos = new Float32Array(n * 3)
    const seed = new Float32Array(n)
    for (let i = 0; i < n; i++) {
      seed[i] = Math.random()
      pos.set([0, 0, 0], i * 3)
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    g.userData.seed = seed
    return g
  }, [])
  useEffect(() => () => sparkGeo.dispose(), [sparkGeo])

  useFrame((state, dt) => {
    const t = state.clock.elapsedTime
    const target = open ? -1.9 : unlocked ? Math.sin(t * 3) * 0.03 - 0.03 : 0
    lidAngle.current += (target - lidAngle.current) * Math.min(1, dt * (open ? 2.2 : 6))
    lid.current.rotation.x = lidAngle.current
    const strength = open ? 1 : unlocked ? 0.75 + Math.sin(t * 2.4) * 0.2 : near ? 0.35 : 0.2
    glow.current.material.opacity = strength
    beam.current.material.opacity = 0.55 + strength * 0.45
    inner.current.visible = lidAngle.current < -0.05
    // kilau: berputar naik di sekitar peti bila sudah terbuka/terbuka-kunci
    const pts = sparkGeo.attributes.position
    const seed = sparkGeo.userData.seed
    sparkles.current.visible = unlocked
    if (unlocked) {
      for (let i = 0; i < seed.length; i++) {
        const k = (t * (0.15 + seed[i] * 0.2) + seed[i]) % 1
        const a = seed[i] * 40 + t * (0.5 + seed[i])
        const r = 0.35 + seed[i] * 0.25 + (open ? k * 0.4 : 0)
        pts.setXYZ(i, Math.cos(a) * r, 1.05 + k * (open ? 1.6 : 0.9), Math.sin(a) * r)
      }
      pts.needsUpdate = true
    }
  })

  const { box, cyl, gem, cone } = shared.geos
  const { marble, wood, woodDark, gold, gemOn, gemOff } = shared.mats
  const top = 1.0 // tinggi permukaan tiang
  return (
    <group position={[p.x, 0, p.z]}>
      {/* sorot cahaya dari plafon + genangan cahaya di lantai */}
      <mesh ref={beam} geometry={cone} material={shared.mats.beam} position-y={WALL_HEIGHT} scale={[1, WALL_HEIGHT - 0.05, 1]} renderOrder={2} />
      <mesh geometry={shared.geos.plane} rotation-x={-Math.PI / 2} position-y={0.008} scale={[2.6, 2.6, 1]} renderOrder={1}>
        <meshBasicMaterial map={shared.mats.glow.map} transparent opacity={0.35} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
      </mesh>

      {/* tiang marmer */}
      <mesh geometry={box} material={marble} scale={[0.75, 0.1, 0.75]} position-y={0.05} castShadow receiveShadow />
      <mesh geometry={cyl} material={marble} scale={[0.24, top - 0.2, 0.24]} position-y={0.1 + (top - 0.2) / 2} castShadow />
      <mesh geometry={box} material={marble} scale={[0.7, 0.1, 0.7]} position-y={top - 0.05} castShadow receiveShadow />
      <mesh geometry={box} material={gold} scale={[0.72, 0.015, 0.72]} position-y={top - 0.1} />
      {/* permata: menyala per tantangan yang selesai */}
      {tasks.map((task, i) => (
        <mesh key={task.id} geometry={gem} material={task.done ? gemOn : gemOff} position={[(i - (tasks.length - 1) / 2) * 0.15, top - 0.05, 0.36]} rotation-y={0.4} />
      ))}

      {/* peti */}
      <group position-y={top}>
        <mesh geometry={box} material={wood} scale={[0.62, 0.3, 0.42]} position-y={0.15} castShadow />
        <mesh geometry={box} material={woodDark} scale={[0.6, 0.02, 0.4]} position-y={0.299} />
        {[-0.24, 0.24].map((x) => (
          <mesh key={x} geometry={box} material={gold} scale={[0.04, 0.31, 0.43]} position={[x, 0.155, 0]} />
        ))}
        <mesh geometry={box} material={gold} scale={[0.63, 0.035, 0.43]} position-y={0.02} />
        {/* cahaya dari dalam saat terbuka */}
        <mesh ref={inner} geometry={shared.geos.plane} material={shared.mats.inner} rotation-x={-Math.PI / 2} position-y={0.29} scale={[0.56, 0.36, 1]} />
        {/* tutup (poros di tepi belakang atas) */}
        <group ref={lid} position={[0, 0.3, -0.21]}>
          <mesh geometry={shared.geos.lid} material={wood} castShadow />
          {[-0.24, 0.24].map((x) => (
            <mesh key={x} geometry={box} material={gold} scale={[0.04, 0.03, 0.03]} position={[x, 0.2, 0.21]} />
          ))}
          {/* plat gembok */}
          <mesh geometry={box} material={gold} scale={[0.09, 0.11, 0.02]} position={[0, -0.02, 0.425]} />
        </group>
        <sprite ref={glow} position-y={0.35} scale={[1.6, 1.6, 1]}>
          <spriteMaterial map={shared.mats.glow.map} transparent depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
        </sprite>
      </group>
      <points ref={sparkles} geometry={sparkGeo}>
        <pointsMaterial size={0.09} map={shared.mats.glow.map} color="#ffe2a0" transparent depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
      </points>
    </group>
  )
}
