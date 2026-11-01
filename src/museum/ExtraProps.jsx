import { Suspense, useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { Text, useTexture } from '@react-three/drei'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { extraProps, WALL_HEIGHT } from '../data/museumLayout'
import { extras } from '../data/extras'
import { exhibition } from '../data/exhibition'
import { photos } from '../data/photos'
import { radialTexture } from '../lib/geometry'
import { getAmbience } from '../lib/ambience'
import { useStore } from '../store'
import { FONT_DISPLAY } from '../components/gallery/galleryShared'

/**
 * Properti tambahan yang menghidupkan ruangan: gramofon, papan neon, lampu tumbler di galeri,
 * balon hati + tali pembatas di sekeliling peti, pohon harapan, dan meja kenangan.
 */
export default function ExtraProps() {
  const shared = useMemo(() => {
    const glow = radialTexture({ inner: 'rgba(255,255,255,1)', outer: 'rgba(255,255,255,0)' })
    return {
      glow,
      box: new THREE.BoxGeometry(1, 1, 1),
      cyl: new THREE.CylinderGeometry(1, 1, 1, 24),
      plane: new THREE.PlaneGeometry(1, 1),
      wood: new THREE.MeshStandardMaterial({ color: '#5b3a22', roughness: 0.55 }),
      woodLight: new THREE.MeshStandardMaterial({ color: '#a77b52', roughness: 0.6 }),
      brass: new THREE.MeshStandardMaterial({ color: '#c99a45', roughness: 0.28, metalness: 0.9 }),
      black: new THREE.MeshStandardMaterial({ color: '#141312', roughness: 0.35 }),
      paper: new THREE.MeshStandardMaterial({ color: '#faf7f0', roughness: 0.85 }),
      velvet: new THREE.MeshStandardMaterial({ color: '#7d1626', roughness: 0.8 }),
    }
  }, [])
  useEffect(
    () => () => {
      shared.glow.dispose()
      Object.values(shared).forEach((v) => v !== shared.glow && v.dispose?.())
    },
    [shared],
  )

  return (
    <group>
      <Gramophone shared={shared} />
      <NeonSign shared={shared} />
      <FairyLights />
      <RopeAndBalloons shared={shared} />
      <WishingTree shared={shared} />
      <Suspense fallback={null}>
        <MemoryTable shared={shared} />
      </Suspense>
    </group>
  )
}

// ------------------------------------------------------------------ gramofon
function Gramophone({ shared }) {
  const p = extraProps.gramophone
  const playing = useStore((s) => s.settings.music && s.settings.sound)
  const disc = useRef()
  const notes = useRef([])
  const hornGeo = useMemo(() => {
    // Corong terompet: profil melengkung diputar (lathe)
    const pts = []
    for (let i = 0; i <= 16; i++) {
      const t = i / 16
      pts.push(new THREE.Vector2(0.018 + Math.pow(t, 2.6) * 0.26, t * 0.42))
    }
    return new THREE.LatheGeometry(pts, 40)
  }, [])
  // Corong terlihat dari dalam juga → dua sisi
  const hornMat = useMemo(() => {
    const m = shared.brass.clone()
    m.side = THREE.DoubleSide
    return m
  }, [shared.brass])
  useEffect(
    () => () => {
      hornGeo.dispose()
      hornMat.dispose()
    },
    [hornGeo, hornMat],
  )

  useFrame((state, dt) => {
    if (playing) disc.current.rotation.y -= dt * 3.5
    const t = state.clock.elapsedTime
    notes.current.forEach((n, i) => {
      if (!n) return
      const k = (t * 0.35 + i / 3) % 1
      n.visible = playing
      n.position.set(0.18 + Math.sin(k * 6 + i) * 0.12, 1.25 + k * 0.9, -0.05)
      n.fillOpacity = Math.sin(k * Math.PI)
    })
  })

  const { box, cyl } = shared
  return (
    <group position={[p.x, 0, p.z]} rotation-y={p.rotY} scale={1.25}>
      {/* meja bundar */}
      <mesh geometry={cyl} material={shared.wood} scale={[0.32, 0.04, 0.32]} position-y={0.72} castShadow />
      <mesh geometry={cyl} material={shared.wood} scale={[0.04, 0.7, 0.04]} position-y={0.36} />
      <mesh geometry={cyl} material={shared.wood} scale={[0.2, 0.03, 0.2]} position-y={0.015} />
      {/* kotak gramofon */}
      <mesh geometry={box} material={shared.woodLight} scale={[0.4, 0.13, 0.36]} position-y={0.805} castShadow />
      <group ref={disc} position-y={0.875}>
        <mesh geometry={cyl} material={shared.black} scale={[0.15, 0.008, 0.15]} />
        <mesh geometry={cyl} scale={[0.05, 0.01, 0.05]}>
          <meshStandardMaterial color="#c0392b" roughness={0.6} />
        </mesh>
      </group>
      {/* lengan jarum */}
      <mesh geometry={box} material={shared.brass} scale={[0.012, 0.012, 0.16]} position={[0.13, 0.9, -0.02]} rotation-y={0.5} />
      {/* leher & corong */}
      <mesh geometry={cyl} material={shared.brass} scale={[0.015, 0.22, 0.015]} position={[-0.14, 0.97, -0.12]} />
      <mesh geometry={hornGeo} material={hornMat} position={[-0.14, 1.06, -0.12]} rotation={[0.9, 0, 0.35]} castShadow />
      {[0, 1, 2].map((i) => (
        <Text key={i} ref={(el) => (notes.current[i] = el)} font={FONT_DISPLAY} fontSize={0.12} color="#d9b46a" anchorX="center" anchorY="middle">
          {i % 2 ? '♫' : '♪'}
        </Text>
      ))}
    </group>
  )
}

// ------------------------------------------------------------------ papan neon
function NeonSign({ shared }) {
  const p = extraProps.neon
  const text = extras.neonText || exhibition.people.map((x) => x.name).join(' & ')
  const heartGeo = useMemo(() => {
    const pts = []
    for (let i = 0; i <= 80; i++) {
      const a = (i / 80) * Math.PI * 2
      const x = 16 * Math.sin(a) ** 3
      const y = 13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)
      pts.push(new THREE.Vector3(x * 0.011, y * 0.011, 0))
    }
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 120, 0.012, 8, true)
  }, [])
  useEffect(() => () => heartGeo.dispose(), [heartGeo])
  const neon = useRef()
  const glow = useRef()
  useFrame((state) => {
    // kedip halus sesekali, seperti neon sungguhan
    const t = state.clock.elapsedTime
    const flick = Math.sin(t * 37) > 0.97 && Math.sin(t * 0.7) > 0.6 ? 0.55 : 1
    if (neon.current) neon.current.color.setScalar(1).multiplyScalar(flick).multiply(new THREE.Color('#ff7fb6'))
    if (glow.current) glow.current.opacity = 0.32 * flick
  })
  return (
    <group position={[p.x, p.y, p.z]} rotation-y={p.rotY}>
      <mesh geometry={shared.plane} scale={[2.6, 1.6, 1]} position-z={0.005}>
        <meshBasicMaterial ref={glow} map={shared.glow} color="#ff5fa2" transparent opacity={0.32} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
      </mesh>
      <mesh geometry={heartGeo} position={[0, 0.32, 0.03]}>
        <meshBasicMaterial ref={neon} color="#ff7fb6" toneMapped={false} />
      </mesh>
      <Text font={FONT_DISPLAY} fontSize={0.2} color="#ffd6ea" outlineWidth={0.01} outlineColor="#ff5fa2" outlineBlur={0.04} anchorX="center" anchorY="middle" position={[0, -0.14, 0.03]}>
        {text}
      </Text>
    </group>
  )
}

// ------------------------------------------------------------------ lampu tumbler di galeri
// Untaian zig-zag di bawah plafon kedua galeri samping (1 draw call untuk semua lampu)
const STRANDS = []
for (const side of [-1, 1]) {
  const x0 = side * 6.3
  const x1 = side * 17.7
  ;[-9.5, -5, -0.5, 4, 8.5].forEach((z, i) => STRANDS.push({ a: [x0, z + (i % 2 ? 1.6 : -1.6)], b: [x1, z + (i % 2 ? -1.6 : 1.6)] }))
}
const BULB_GAP = 0.32
const SAG = 0.55
const STRAND_Y = WALL_HEIGHT - 0.25

function FairyLights() {
  const ambience = useStore((s) => s.settings.ambience)
  const bright = ambience === 'malam' ? 1.35 : ambience === 'senja' ? 1 : 0.75
  const ref = useRef()
  const { points, wire } = useMemo(() => {
    const pts = []
    const wirePts = []
    for (const s of STRANDS) {
      const len = Math.hypot(s.b[0] - s.a[0], s.b[1] - s.a[1])
      const n = Math.floor(len / BULB_GAP)
      let prev = null
      for (let i = 0; i <= n; i++) {
        const t = i / n
        const p = new THREE.Vector3(
          THREE.MathUtils.lerp(s.a[0], s.b[0], t),
          STRAND_Y - Math.sin(t * Math.PI) * SAG,
          THREE.MathUtils.lerp(s.a[1], s.b[1], t),
        )
        if (i > 0 && i < n) pts.push(p.clone().add(new THREE.Vector3(0, -0.04, 0)))
        if (prev) wirePts.push(prev, p)
        prev = p
      }
    }
    return { points: pts, wire: new THREE.BufferGeometry().setFromPoints(wirePts) }
  }, [])
  const bulbGeo = useMemo(() => new THREE.SphereGeometry(0.03, 8, 6), [])
  const bulbMat = useMemo(() => new THREE.MeshBasicMaterial({ toneMapped: false }), [])
  useEffect(
    () => () => {
      wire.dispose()
      bulbGeo.dispose()
      bulbMat.dispose()
    },
    [wire, bulbGeo, bulbMat],
  )
  useEffect(() => {
    const m = new THREE.Matrix4()
    points.forEach((p, i) => ref.current.setMatrixAt(i, m.makeTranslation(p.x, p.y, p.z)))
    ref.current.instanceMatrix.needsUpdate = true
    ref.current.computeBoundingSphere()
  }, [points])

  // Kelap-kelip pelan (diperbarui 10× per detik saja)
  const timer = useRef(0)
  const c = useMemo(() => new THREE.Color(), [])
  useFrame((state, dt) => {
    timer.current -= dt
    if (timer.current > 0) return
    timer.current = 0.1
    const t = state.clock.elapsedTime
    for (let i = 0; i < points.length; i++) {
      const tw = 0.7 + 0.3 * Math.sin(t * 1.6 + i * 1.7)
      c.set(i % 5 === 0 ? '#ffc3d6' : '#ffd99a').multiplyScalar(tw * bright)
      ref.current.setColorAt(i, c)
    }
    ref.current.instanceColor.needsUpdate = true
  })

  return (
    <group>
      <lineSegments geometry={wire}>
        <lineBasicMaterial color="#2b2622" />
      </lineSegments>
      <instancedMesh ref={ref} args={[bulbGeo, bulbMat, points.length]} frustumCulled={false} />
    </group>
  )
}

// ------------------------------------------------------------------ tali pembatas + balon hati di sekeliling peti
function heartShape(s) {
  const h = new THREE.Shape()
  h.moveTo(0, -0.9 * s)
  h.bezierCurveTo(-1.1 * s, -0.1 * s, -0.9 * s, 0.85 * s, 0, 0.45 * s)
  h.bezierCurveTo(0.9 * s, 0.85 * s, 1.1 * s, -0.1 * s, 0, -0.9 * s)
  return h
}

const BALLOONS = [
  { post: [-1, 1], off: [-0.15, 2.05, 0.05], color: '#e8436a' },
  { post: [-1, 1], off: [0.18, 2.3, -0.08], color: '#f6a5c0' },
  { post: [1, 1], off: [0.12, 2.15, 0.06], color: '#e8436a' },
  { post: [1, 1], off: [-0.16, 2.4, -0.05], color: '#e7b85a' },
]

function RopeAndBalloons({ shared }) {
  const r = extraProps.rope
  const h = r.half
  const posts = [
    [-h, -h],
    [h, -h],
    [h, h],
    [-h, h],
  ]
  const ropeGeo = useMemo(() => {
    const parts = []
    for (let i = 0; i < 4; i++) {
      const [ax, az] = posts[i]
      const [bx, bz] = posts[(i + 1) % 4]
      const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(ax, 0.86, az), new THREE.Vector3((ax + bx) / 2, 0.62, (az + bz) / 2), new THREE.Vector3(bx, 0.86, bz))
      parts.push(new THREE.TubeGeometry(curve, 16, 0.022, 8, false))
    }
    const g = mergeGeometries(parts)
    parts.forEach((p) => p.dispose())
    return g
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [h])
  const balloonGeo = useMemo(() => new THREE.ExtrudeGeometry(heartShape(0.17), { depth: 0.08, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.06, bevelSegments: 4, curveSegments: 16 }).center(), [])
  const balloonMats = useMemo(() => BALLOONS.map((b) => new THREE.MeshStandardMaterial({ color: b.color, roughness: 0.25, metalness: 0.1, emissive: b.color, emissiveIntensity: 0.12 })), [])
  const strings = useMemo(() => new THREE.BufferGeometry().setFromPoints(BALLOONS.flatMap(() => [new THREE.Vector3(), new THREE.Vector3()])), [])
  useEffect(
    () => () => {
      ropeGeo.dispose()
      balloonGeo.dispose()
      balloonMats.forEach((m) => m.dispose())
      strings.dispose()
    },
    [ropeGeo, balloonGeo, balloonMats, strings],
  )

  const balloons = useRef([])
  useFrame((state) => {
    const t = state.clock.elapsedTime
    const pos = strings.attributes.position
    BALLOONS.forEach((b, i) => {
      const m = balloons.current[i]
      if (!m) return
      const px = b.post[0] * h
      const pz = b.post[1] * h
      const x = px + b.off[0] + Math.sin(t * 0.7 + i) * 0.05
      const y = b.off[1] + Math.sin(t * 1.1 + i * 2) * 0.06
      const z = pz + b.off[2] + Math.cos(t * 0.6 + i) * 0.05
      m.position.set(x, y, z)
      m.rotation.set(Math.sin(t * 0.8 + i) * 0.12, Math.sin(t * 0.5 + i) * 0.5, Math.sin(t * 0.9 + i) * 0.1)
      pos.setXYZ(i * 2, px, 1.0, pz)
      pos.setXYZ(i * 2 + 1, x, y - 0.2, z)
    })
    pos.needsUpdate = true
  })

  return (
    <group position={[r.x, 0, r.z]}>
      {posts.map(([x, z], i) => (
        <group key={i} position={[x, 0, z]}>
          <mesh geometry={shared.cyl} material={shared.brass} scale={[0.13, 0.03, 0.13]} position-y={0.015} castShadow />
          <mesh geometry={shared.cyl} material={shared.brass} scale={[0.025, 0.92, 0.025]} position-y={0.46} castShadow />
          <mesh position-y={0.94} material={shared.brass}>
            <sphereGeometry args={[0.045, 16, 12]} />
          </mesh>
        </group>
      ))}
      <mesh geometry={ropeGeo} material={shared.velvet} castShadow />
      {BALLOONS.map((b, i) => (
        <mesh key={i} ref={(el) => (balloons.current[i] = el)} geometry={balloonGeo} material={balloonMats[i]} />
      ))}
      <lineSegments geometry={strings}>
        <lineBasicMaterial color="#e9e2d6" />
      </lineSegments>
    </group>
  )
}

// ------------------------------------------------------------------ pohon harapan
function WishingTree({ shared }) {
  const p = extraProps.tree
  const { trunkGeo, tagSpots } = useMemo(() => {
    // Batang & cabang: rekursif dengan acak deterministik, digabung jadi 1 geometri
    let seed = 7
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
    const parts = []
    const tips = []
    const up = new THREE.Vector3(0, 1, 0)
    function branch(start, dir, len, rad, depth) {
      const end = start.clone().addScaledVector(dir, len)
      const g = new THREE.CylinderGeometry(rad * 0.7, rad, len, 7, 1)
      g.translate(0, len / 2, 0)
      g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(up, dir))
      g.translate(start.x, start.y, start.z)
      parts.push(g)
      if (depth === 0) {
        tips.push(end)
        return
      }
      const n = depth > 2 ? 2 : 3
      for (let i = 0; i < n; i++) {
        const a = rnd() * Math.PI * 2
        const d = dir.clone().add(new THREE.Vector3(Math.cos(a) * 0.75, 0.25 + rnd() * 0.3, Math.sin(a) * 0.75)).normalize()
        branch(end, d, len * (0.62 + rnd() * 0.15), rad * 0.62, depth - 1)
        if (depth <= 2) tips.push(end.clone().lerp(start, 0.35))
      }
    }
    branch(new THREE.Vector3(0, 0.35, 0), up, 1.1, 0.11, 4)
    const g = mergeGeometries(parts.map((x) => x.toNonIndexed()))
    parts.forEach((x) => x.dispose())
    return { trunkGeo: g, tagSpots: tips.filter((t) => t.y > 1.0).slice(0, 40) }
  }, [])
  const tagGeo = useMemo(() => new THREE.PlaneGeometry(0.12, 0.17).translate(0, -0.11, 0), [])
  const tagMat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.8, side: THREE.DoubleSide, emissive: '#ffd9e4', emissiveIntensity: 0.25 }), [])
  const barkMat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#e9e1d4', roughness: 0.9 }), [])
  useEffect(
    () => () => {
      trunkGeo.dispose()
      tagGeo.dispose()
      tagMat.dispose()
      barkMat.dispose()
    },
    [trunkGeo, tagGeo, tagMat, barkMat],
  )
  const tags = useRef()
  useEffect(() => {
    const c = new THREE.Color()
    tagSpots.forEach((_, i) => tags.current.setColorAt(i, c.set(['#f7c6d4', '#fbe7c6', '#f4f0e8', '#e9b8c9'][i % 4])))
    tags.current.instanceColor.needsUpdate = true
  }, [tagSpots])
  const o = useMemo(() => new THREE.Object3D(), [])
  useFrame((state) => {
    const t = state.clock.elapsedTime
    tagSpots.forEach((s, i) => {
      o.position.copy(s)
      o.rotation.set(Math.sin(t * 1.3 + i) * 0.18, i * 1.3 + Math.sin(t * 0.7 + i) * 0.3, Math.sin(t * 1.1 + i * 2) * 0.12)
      o.updateMatrix()
      tags.current.setMatrixAt(i, o.matrix)
    })
    tags.current.instanceMatrix.needsUpdate = true
  })

  return (
    <group position={[p.x, 0, p.z]}>
      {/* pot */}
      <mesh geometry={shared.cyl} scale={[0.42, 0.36, 0.42]} position-y={0.18} castShadow>
        <meshStandardMaterial color="#3a3531" roughness={0.7} />
      </mesh>
      <mesh geometry={shared.cyl} material={shared.brass} scale={[0.44, 0.03, 0.44]} position-y={0.36} />
      <mesh geometry={trunkGeo} material={barkMat} castShadow />
      <instancedMesh ref={tags} args={[tagGeo, tagMat, tagSpots.length]} frustumCulled={false} />
      <Text font={FONT_DISPLAY} fontSize={0.1} color="#5d564d" anchorX="center" anchorY="middle" position={[0, 0.2, 0.43]}>
        Pohon Harapan
      </Text>
    </group>
  )
}

// ------------------------------------------------------------------ meja kenangan
function MemoryTable({ shared }) {
  const p = extraProps.table
  const list = extras.memoryTable.photoIds.map((id) => photos.find((ph) => ph.id === id)).filter(Boolean)
  const textures = useTexture(list.map((ph) => ph.thumb || ph.src))
  const mats = useMemo(
    () =>
      textures.map((t) => {
        t.colorSpace = THREE.SRGBColorSpace
        return new THREE.MeshStandardMaterial({ map: t, roughness: 0.6 })
      }),
    [textures],
  )
  useEffect(() => () => mats.forEach((m) => m.dispose()), [mats])
  // Posisi polaroid berserakan (deterministik)
  const layout = useMemo(
    () =>
      list.map((ph, i) => ({
        x: -0.55 + (i % 3) * 0.42 + (i > 2 ? 0.15 : 0),
        z: (i > 2 ? 0.14 : -0.16) + Math.sin(i * 2.3) * 0.05,
        r: Math.sin(i * 1.7) * 0.5,
        portrait: ph.size[1] > ph.size[0],
      })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  )
  const top = 0.76
  return (
    <group position={[p.x, 0, p.z]} rotation-y={p.rotY}>
      <mesh geometry={shared.box} material={shared.wood} scale={[p.w, 0.05, p.d]} position-y={top - 0.025} castShadow receiveShadow />
      {[
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ].map(([sx, sz], i) => (
        <mesh key={i} geometry={shared.box} material={shared.wood} scale={[0.05, top - 0.05, 0.05]} position={[sx * (p.w / 2 - 0.07), (top - 0.05) / 2, sz * (p.d / 2 - 0.07)]} />
      ))}
      {layout.map((l, i) => {
        const [w, h] = l.portrait ? [0.2, 0.25] : [0.25, 0.2]
        return (
          <group key={i} position={[l.x, top + 0.002 + i * 0.0015, l.z]} rotation={[-Math.PI / 2, 0, l.r]}>
            <mesh geometry={shared.plane} material={shared.paper} scale={[w + 0.03, h + 0.07, 1]} position-y={-0.015} />
            <mesh geometry={shared.plane} material={mats[i]} scale={[w, h, 1]} position-z={0.001} />
          </group>
        )
      })}
      {/* lampu meja */}
      <group position={[0.55, top, -0.26]}>
        <mesh geometry={shared.cyl} material={shared.brass} scale={[0.07, 0.02, 0.07]} position-y={0.01} />
        <mesh geometry={shared.cyl} material={shared.brass} scale={[0.012, 0.3, 0.012]} position-y={0.16} />
        <mesh position-y={0.34}>
          <coneGeometry args={[0.11, 0.13, 24, 1, true]} />
          <meshStandardMaterial color="#efe3c8" emissive="#ffd38a" emissiveIntensity={0.9} side={THREE.DoubleSide} />
        </mesh>
        <sprite position-y={0.28} scale={[0.9, 0.9, 1]}>
          <spriteMaterial map={shared.glow} color="#ffcf80" transparent opacity={0.4} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
        </sprite>
      </group>
      <Text font={FONT_DISPLAY} fontSize={0.075} color="#3a342d" anchorX="center" anchorY="middle" position={[0, top - 0.025, p.d / 2 + 0.003]}>
        Meja Kenangan
      </Text>
    </group>
  )
}
