import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { Text } from '@react-three/drei'
import { GARDEN, GARDEN_DOORS, gardenWalls, gardenProps, WALL_HEIGHT } from '../data/museumLayout'
import { exhibition } from '../data/exhibition'
import { radialTexture } from '../lib/geometry'
import { useStore } from '../store'
import { useMuseumMaterials } from './useMuseumMaterials'
import { FONT_DISPLAY, FONT_BODY } from '../components/gallery/galleryShared'

/**
 * TAMAN BINTANG — taman terbuka di utara museum: langit malam berbintang & bulan, rumput,
 * jalan setapak batu, air mancur (lempar koin), ayunan berdua, pohon berlampu, lampu taman,
 * kunang-kunang, dan bunga. Semuanya prosedural (tanpa file model).
 */
const CX = (GARDEN.minX + GARDEN.maxX) / 2
const CZ = (GARDEN.minZ + GARDEN.maxZ) / 2

export default function Garden() {
  const m = useMuseumMaterials()
  const shared = useMemo(() => {
    const glow = radialTexture({ inner: 'rgba(255,255,255,1)', outer: 'rgba(255,255,255,0)' })
    return {
      glow,
      box: new THREE.BoxGeometry(1, 1, 1),
      cyl: new THREE.CylinderGeometry(1, 1, 1, 20),
      sphere: new THREE.SphereGeometry(1, 16, 12),
      plane: new THREE.PlaneGeometry(1, 1),
      ico: new THREE.IcosahedronGeometry(1, 1),
      wood: new THREE.MeshStandardMaterial({ color: '#6e4a2f', roughness: 0.7 }),
      iron: new THREE.MeshStandardMaterial({ color: '#2a2724', roughness: 0.45, metalness: 0.6 }),
      stone: new THREE.MeshStandardMaterial({ color: '#b9b0a3', roughness: 0.85 }),
      hedge: new THREE.MeshStandardMaterial({ color: '#1f3d26', roughness: 0.95, flatShading: true }),
      leaf: new THREE.MeshStandardMaterial({ color: '#2a5230', roughness: 0.9, flatShading: true }),
      warm: new THREE.MeshBasicMaterial({ color: '#ffd9a0', toneMapped: false }),
      glowMat: new THREE.MeshBasicMaterial({ map: glow, color: '#ffbf70', transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }),
    }
  }, [])
  useEffect(() => () => Object.values(shared).forEach((v) => v.dispose?.()), [shared])

  return (
    <group>
      <Sky />
      <Ground />
      <Doorways plaster={m.plaster} />
      <Hedges shared={shared} />
      <Fountain shared={shared} />
      <Swing shared={shared} />
      {gardenProps.trees.map((t, i) => (
        <Tree key={i} tree={t} shared={shared} seed={i} />
      ))}
      {gardenProps.lamps.map((l, i) => (
        <LampPost key={i} lamp={l} shared={shared} />
      ))}
      <Flowers />
      <Fireflies />
      {/* Cahaya taman: hangat dari lampu-lampu + sinar bulan kebiruan */}
      <pointLight position={[0, 3.2, -17.5]} color="#ffcf96" intensity={26} distance={16} decay={1.6} />
      <pointLight position={[-11, 3.2, -18]} color="#ffcf96" intensity={14} distance={12} decay={1.6} />
      <pointLight position={[11, 3.2, -18]} color="#ffcf96" intensity={14} distance={12} decay={1.6} />
    </group>
  )
}

// ------------------------------------------------------------------ langit
function Sky() {
  const res = useMemo(() => {
    const dome = new THREE.SphereGeometry(70, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2)
    const domeMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: { top: { value: new THREE.Color('#070a1f') }, mid: { value: new THREE.Color('#1c1f4a') }, bottom: { value: new THREE.Color('#5a3a5e') } },
      vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader:
        'uniform vec3 top; uniform vec3 mid; uniform vec3 bottom; varying vec3 vP; void main(){ float h = clamp(vP.y / 70.0, 0.0, 1.0); vec3 c = mix(bottom, mid, smoothstep(0.0, 0.18, h)); c = mix(c, top, smoothstep(0.18, 0.8, h)); gl_FragColor = vec4(c, 1.0); }',
    })
    // Bintang: titik acak di belahan atas langit
    const n = 900
    const pos = new Float32Array(n * 3)
    const col = new Float32Array(n * 3)
    for (let i = 0; i < n; i++) {
      const u = Math.random() * Math.PI * 2
      const v = Math.acos(1 - Math.random() * 0.92) // lebih rapat ke atas
      const r = 62
      pos[i * 3] = Math.sin(v) * Math.cos(u) * r
      pos[i * 3 + 1] = Math.cos(v) * r + 2
      pos[i * 3 + 2] = Math.sin(v) * Math.sin(u) * r
      const b = 0.55 + Math.random() * 0.45
      const warm = Math.random() < 0.15
      col[i * 3] = b
      col[i * 3 + 1] = b * (warm ? 0.9 : 0.95)
      col[i * 3 + 2] = b * (warm ? 0.75 : 1)
    }
    const stars = new THREE.BufferGeometry()
    stars.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    stars.setAttribute('color', new THREE.BufferAttribute(col, 3))
    const starMat = new THREE.PointsMaterial({ size: 0.32, vertexColors: true, sizeAttenuation: true, depthWrite: false, toneMapped: false, transparent: true })
    const moonGlow = new THREE.MeshBasicMaterial({
      map: radialTexture({ inner: 'rgba(255,246,220,0.9)', outer: 'rgba(255,246,220,0)' }),
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
    })
    return { dome, domeMat, stars, starMat, moonGlow }
  }, [])
  useEffect(() => () => Object.values(res).forEach((v) => (v.map?.dispose(), v.dispose?.())), [res])
  const starsRef = useRef()
  // Kerlip halus: opasitas bintang naik-turun pelan
  useFrame(({ clock }) => {
    res.starMat.opacity = 0.85 + Math.sin(clock.elapsedTime * 1.3) * 0.1
    if (starsRef.current) starsRef.current.rotation.y = clock.elapsedTime * 0.004
  })
  return (
    <group position={[CX, 0, CZ]}>
      <mesh geometry={res.dome} material={res.domeMat} renderOrder={-10} />
      <points ref={starsRef} geometry={res.stars} material={res.starMat} renderOrder={-9} />
      <group position={[-18, 26, -40]}>
        <mesh>
          <sphereGeometry args={[2.4, 24, 16]} />
          <meshBasicMaterial color="#fff4d6" toneMapped={false} />
        </mesh>
        <mesh material={res.moonGlow} scale={16} renderOrder={-8}>
          <planeGeometry args={[1, 1]} />
        </mesh>
      </group>
    </group>
  )
}

// ------------------------------------------------------------------ rumput & jalan setapak
function grassTexture() {
  const c = document.createElement('canvas')
  c.width = c.height = 256
  const x = c.getContext('2d')
  x.fillStyle = '#2d5a2c'
  x.fillRect(0, 0, 256, 256)
  for (let i = 0; i < 2600; i++) {
    const g = 70 + Math.random() * 70
    x.fillStyle = `rgba(${30 + Math.random() * 30},${g},${30 + Math.random() * 25},${0.35 + Math.random() * 0.4})`
    x.fillRect(Math.random() * 256, Math.random() * 256, 1 + Math.random() * 2, 2 + Math.random() * 4)
  }
  const t = new THREE.CanvasTexture(c)
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.repeat.set(14, 5)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}

function Ground() {
  const res = useMemo(() => {
    const w = GARDEN.maxX - GARDEN.minX + 2
    const d = GARDEN.maxZ - GARDEN.minZ + 0.5
    const grass = new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2).translate(0, 0, -0.25)
    // diwarnai kebiruan & lebih gelap supaya terasa malam
    const grassMat = new THREE.MeshStandardMaterial({ map: grassTexture(), color: '#6f7f8c', roughness: 1 })
    // Batu pijakan: dari kedua pintu melengkung ke air mancur, plus lingkaran di sekelilingnya
    const stones = []
    const curve = (x0) =>
      new THREE.QuadraticBezierCurve3(new THREE.Vector3(x0, 0, -12.4), new THREE.Vector3(x0 * 0.75, 0, -17.5), new THREE.Vector3(Math.sign(x0) * 2.6, 0, -18))
    for (const x0 of GARDEN_DOORS) {
      const cv = curve(x0)
      const n = 22
      for (let i = 0; i <= n; i++) stones.push(cv.getPoint(i / n))
    }
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * Math.PI * 2
      stones.push(new THREE.Vector3(Math.cos(a) * 2.75, 0, -18 + Math.sin(a) * 2.75))
    }
    const stoneGeo = new THREE.CylinderGeometry(0.32, 0.36, 0.04, 9)
    return { grass, grassMat, stones, stoneGeo, stoneMat: new THREE.MeshStandardMaterial({ color: '#a59d90', roughness: 0.9 }) }
  }, [])
  useEffect(() => () => [res.grass, res.grassMat.map, res.grassMat, res.stoneGeo, res.stoneMat].forEach((v) => v.dispose()), [res])
  const inst = useRef()
  useEffect(() => {
    const m = new THREE.Matrix4()
    const q = new THREE.Quaternion()
    res.stones.forEach((p, i) => {
      const s = 0.8 + ((i * 37) % 10) / 25
      m.compose(new THREE.Vector3(p.x, 0.02, p.z), q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), i * 1.7), new THREE.Vector3(s, 1, s))
      inst.current.setMatrixAt(i, m)
    })
    inst.current.instanceMatrix.needsUpdate = true
  }, [res])
  return (
    <group>
      <mesh geometry={res.grass} material={res.grassMat} position={[CX, 0.001, CZ]} receiveShadow />
      <instancedMesh ref={inst} args={[res.stoneGeo, res.stoneMat, res.stones.length]} receiveShadow />
    </group>
  )
}

// ------------------------------------------------------------------ pintu: ambang atas + papan nama
function Doorways({ plaster }) {
  const rooms = exhibition.rooms
  return (
    <group>
      {GARDEN_DOORS.map((x) => (
        <group key={x} position={[x, 0, -12]}>
          {/* ambang atas pintu (dinding di atas bukaan) */}
          <mesh material={plaster} position={[0, (3.0 + WALL_HEIGHT) / 2, 0]}>
            <boxGeometry args={[2.42, WALL_HEIGHT - 3.0, 0.3]} />
          </mesh>
          {/* papan nama di sisi museum & sisi taman */}
          <Text font={FONT_BODY} fontSize={0.09} letterSpacing={0.2} color="#3a3128" anchorX="center" anchorY="middle" position={[0, 3.25, 0.16]}>
            {`→ ${rooms.garden ?? 'Taman Bintang'}`.toUpperCase()}
          </Text>
          <Text font={FONT_BODY} fontSize={0.09} letterSpacing={0.2} color="#e9dcc6" anchorX="center" anchorY="middle" position={[0, 3.25, -0.16]} rotation-y={Math.PI}>
            {`→ ${x < 0 ? rooms.west : rooms.east}`.toUpperCase()}
          </Text>
        </group>
      ))}
    </group>
  )
}

// ------------------------------------------------------------------ pagar tanaman
function Hedges({ shared }) {
  return (
    <group>
      {gardenWalls.map((w) => (
        <group key={w.id}>
          <mesh geometry={shared.box} material={shared.hedge} scale={[w.w, w.height, w.d]} position={[w.x, w.height / 2, w.z]} castShadow receiveShadow />
          {/* gumpalan daun di atas pagar supaya tidak kaku */}
          {Array.from({ length: Math.round(Math.max(w.w, w.d) / 1.4) }, (_, i) => {
            const n = Math.round(Math.max(w.w, w.d) / 1.4)
            const t = (i + 0.5) / n - 0.5
            const alongX = w.w > w.d
            return (
              <mesh
                key={i}
                geometry={shared.ico}
                material={shared.hedge}
                scale={[0.62, 0.42, 0.62]}
                position={[w.x + (alongX ? t * w.w : 0), w.height, w.z + (alongX ? 0 : t * w.d)]}
                rotation-y={i}
              />
            )
          })}
        </group>
      ))}
    </group>
  )
}

// ------------------------------------------------------------------ air mancur
function Fountain({ shared }) {
  const f = gardenProps.fountain
  const toss = useStore((s) => s.fountainToss)
  const res = useMemo(() => {
    const basin = new THREE.LatheGeometry(
      [
        [0, 0.05],
        [f.r, 0.05],
        [f.r + 0.12, 0.12],
        [f.r + 0.12, 0.5],
        [f.r - 0.05, 0.55],
        [f.r - 0.1, 0.3],
        [0, 0.3],
      ].map(([x, y]) => new THREE.Vector2(x, y)),
      40,
    )
    const bowl = new THREE.LatheGeometry(
      [
        [0, 1.25],
        [0.18, 1.0],
        [0.2, 0.3],
        [0.28, 0.3],
        [0.28, 1.05],
        [0.75, 1.3],
        [0.8, 1.42],
        [0.7, 1.4],
        [0, 1.3],
      ].map(([x, y]) => new THREE.Vector2(x, y)),
      32,
    )
    const water = new THREE.CircleGeometry(f.r - 0.05, 40).rotateX(-Math.PI / 2)
    const waterMat = new THREE.MeshStandardMaterial({ color: '#2d5f86', emissive: '#16324f', roughness: 0.1, metalness: 0.3, transparent: true, opacity: 0.9 })
    const drop = new THREE.SphereGeometry(0.03, 6, 4)
    const dropMat = new THREE.MeshBasicMaterial({ color: '#cfe8ff', transparent: true, opacity: 0.85, toneMapped: false })
    const ring = new THREE.RingGeometry(0.1, 0.14, 24).rotateX(-Math.PI / 2)
    const ringMat = new THREE.MeshBasicMaterial({ color: '#dff0ff', transparent: true, opacity: 0, depthWrite: false })
    return { basin, bowl, water, waterMat, drop, dropMat, ring, ringMat }
  }, [f.r])
  useEffect(() => () => Object.values(res).forEach((v) => v.dispose?.()), [res])

  // Air memancar dari puncak, jatuh ke kolam (lintasan parabola)
  const drops = useRef()
  const ringRef = useRef()
  const coin = useRef()
  const tossT = useRef(-10)
  useEffect(() => {
    if (toss) tossT.current = 0
  }, [toss])
  const N = 90
  const seeds = useMemo(() => Array.from({ length: N }, () => ({ a: Math.random() * Math.PI * 2, ph: Math.random(), v: 0.75 + Math.random() * 0.3 })), [])
  useFrame(({ clock }, dt) => {
    const t = clock.elapsedTime
    const mtx = new THREE.Matrix4()
    seeds.forEach((s, i) => {
      const k = (t * 0.55 * s.v + s.ph) % 1
      const r = k * 0.72 * s.v
      const y = 1.45 + k * 1.1 - k * k * 2.2
      mtx.makeTranslation(f.x + Math.cos(s.a) * r, Math.max(0.32, y), f.z + Math.sin(s.a) * r)
      drops.current.setMatrixAt(i, mtx)
    })
    drops.current.instanceMatrix.needsUpdate = true
    // Koin: melambung dari tepi lalu tenggelam, lalu riak
    tossT.current += dt
    const c = tossT.current
    if (c < 0.8) {
      coin.current.visible = true
      const p = c / 0.8
      coin.current.position.set(f.x + (1 - p) * 1.6, 0.35 + Math.sin(p * Math.PI) * 1.4, f.z + 1.3 - p * 1.0)
      coin.current.rotation.x = c * 18
    } else coin.current.visible = false
    const rp = (c - 0.8) / 1.4
    if (rp > 0 && rp < 1) {
      ringRef.current.position.set(f.x + 0.0, 0.32, f.z + 0.3)
      ringRef.current.scale.setScalar(1 + rp * 6)
      res.ringMat.opacity = 0.7 * (1 - rp)
    } else res.ringMat.opacity = 0
  })
  return (
    <group>
      <group position={[f.x, 0, f.z]}>
        <mesh geometry={res.basin} material={shared.stone} castShadow receiveShadow />
        <mesh geometry={res.water} material={res.waterMat} position-y={0.31} />
        <mesh geometry={res.bowl} material={shared.stone} castShadow />
        <mesh geometry={res.water} material={res.waterMat} position-y={1.36} scale={0.46} />
      </group>
      <instancedMesh ref={drops} args={[res.drop, res.dropMat, N]} frustumCulled={false} />
      <mesh ref={ringRef} geometry={res.ring} material={res.ringMat} />
      <mesh ref={coin} visible={false}>
        <cylinderGeometry args={[0.05, 0.05, 0.01, 16]} />
        <meshStandardMaterial color="#e2b84a" metalness={0.9} roughness={0.25} />
      </mesh>
      <Text font={FONT_DISPLAY} fontSize={0.15} color="#f3e6cf" anchorX="center" anchorY="middle" position={[f.x, 0.03, f.z + f.r + 0.38]} rotation-x={-Math.PI / 2}>
        lempar koin, ucapkan harapan
      </Text>
    </group>
  )
}

// ------------------------------------------------------------------ ayunan berdua
function Swing({ shared }) {
  const sw = gardenProps.swing
  const seat = useRef()
  useFrame(({ clock }) => {
    seat.current.rotation.x = Math.sin(clock.elapsedTime * 1.1) * 0.12
  })
  const H = 2.3
  return (
    <group position={[sw.x, 0, sw.z]} rotation-y={sw.rotY}>
      {/* rangka A */}
      {[-1, 1].map((sx) => (
        <group key={sx} position={[sx * (sw.w / 2), 0, 0]}>
          <mesh geometry={shared.box} material={shared.wood} scale={[0.1, H + 0.2, 0.1]} position={[0, H / 2, 0.45]} rotation-x={-0.2} castShadow />
          <mesh geometry={shared.box} material={shared.wood} scale={[0.1, H + 0.2, 0.1]} position={[0, H / 2, -0.45]} rotation-x={0.2} castShadow />
        </group>
      ))}
      <mesh geometry={shared.box} material={shared.wood} scale={[sw.w + 0.3, 0.12, 0.12]} position-y={H} castShadow />
      {/* bangku gantung (berayun) */}
      <group ref={seat} position-y={H}>
        {[-0.75, 0.75].map((x) => (
          <mesh key={x} geometry={shared.box} material={shared.iron} scale={[0.02, H - 0.55, 0.02]} position={[x, -(H - 0.55) / 2, 0]} />
        ))}
        <mesh geometry={shared.box} material={shared.wood} scale={[1.7, 0.07, 0.5]} position={[0, -(H - 0.55), 0]} castShadow />
        <mesh geometry={shared.box} material={shared.wood} scale={[1.7, 0.45, 0.06]} position={[0, -(H - 0.55) + 0.24, -0.24]} rotation-x={-0.12} castShadow />
      </group>
      {/* lampu tumbler di palang atas */}
      {Array.from({ length: 9 }, (_, i) => (
        <mesh key={i} geometry={shared.sphere} material={shared.warm} scale={0.035} position={[-sw.w / 2 + (i / 8) * sw.w, H - 0.08 - Math.sin((i / 8) * Math.PI) * 0.12, 0.07]} />
      ))}
    </group>
  )
}

// ------------------------------------------------------------------ pohon berlampu
function Tree({ tree, shared, seed }) {
  const lights = useMemo(() => {
    const out = []
    for (let i = 0; i < 18; i++) {
      const a = i * 2.4 + seed
      const y = 1.8 + (i / 18) * 1.6
      const r = 1.05 - (i / 18) * 0.5
      out.push([Math.cos(a) * r, y, Math.sin(a) * r])
    }
    return out
  }, [seed])
  const s = tree.s
  return (
    <group position={[tree.x, 0, tree.z]} scale={s} rotation-y={seed}>
      <mesh geometry={shared.cyl} material={shared.wood} scale={[0.14, 2.0, 0.14]} position-y={1.0} castShadow />
      <mesh geometry={shared.ico} material={shared.leaf} scale={[1.1, 0.95, 1.1]} position-y={2.35} castShadow />
      <mesh geometry={shared.ico} material={shared.leaf} scale={[0.85, 0.75, 0.85]} position={[0.35, 3.0, 0.1]} castShadow />
      <mesh geometry={shared.ico} material={shared.leaf} scale={[0.7, 0.6, 0.7]} position={[-0.3, 3.3, -0.2]} castShadow />
      {lights.map((p, i) => (
        <mesh key={i} geometry={shared.sphere} material={shared.warm} scale={0.04} position={p} />
      ))}
    </group>
  )
}

function LampPost({ lamp, shared }) {
  return (
    <group position={[lamp.x, 0, lamp.z]}>
      <mesh geometry={shared.cyl} material={shared.iron} scale={[0.05, 2.6, 0.05]} position-y={1.3} castShadow />
      <mesh geometry={shared.cyl} material={shared.iron} scale={[0.12, 0.08, 0.12]} position-y={0.04} />
      <mesh geometry={shared.sphere} material={shared.warm} scale={0.17} position-y={2.72} />
      <mesh geometry={shared.cyl} material={shared.iron} scale={[0.14, 0.04, 0.14]} position-y={2.9} />
      <mesh geometry={shared.plane} material={shared.glowMat} scale={1.5} position-y={2.72} renderOrder={2} onUpdate={(o) => (o.userData.billboard = true)} />
    </group>
  )
}

// ------------------------------------------------------------------ bunga di tepi pagar
function Flowers() {
  const ref = useRef()
  const N = 220
  const res = useMemo(() => {
    const geo = new THREE.IcosahedronGeometry(0.07, 0)
    const mat = new THREE.MeshStandardMaterial({ roughness: 0.7 })
    return { geo, mat }
  }, [])
  useEffect(() => () => (res.geo.dispose(), res.mat.dispose()), [res])
  useEffect(() => {
    const m = new THREE.Matrix4()
    const c = new THREE.Color()
    const palette = ['#ff9fb8', '#ffd36e', '#f4f1ff', '#c59bff', '#ff7a7a']
    for (let i = 0; i < N; i++) {
      // sepanjang pagar utara & samping, sedikit menjorok ke dalam
      const side = i % 3
      let x
      let z
      if (side === 0) {
        x = -17 + Math.random() * 34
        z = -23.5 + Math.random() * 0.6
      } else {
        x = (side === 1 ? -17.5 : 17.5) + (Math.random() - 0.5) * 0.6 * (side === 1 ? 1 : -1)
        z = -23 + Math.random() * 10
      }
      // jangan menutupi pintu
      if (GARDEN_DOORS.some((d) => Math.abs(x - d) < 1.6) && z > -13.5) continue
      m.makeTranslation(x, 0.12 + Math.random() * 0.2, z)
      ref.current.setMatrixAt(i, m)
      ref.current.setColorAt(i, c.set(palette[i % palette.length]))
    }
    ref.current.instanceMatrix.needsUpdate = true
    ref.current.instanceColor.needsUpdate = true
  }, [])
  return <instancedMesh ref={ref} args={[res.geo, res.mat, N]} />
}

// ------------------------------------------------------------------ kunang-kunang
function Fireflies() {
  const ref = useRef()
  const N = 70
  const res = useMemo(() => {
    const geo = new THREE.SphereGeometry(0.03, 6, 4)
    const mat = new THREE.MeshBasicMaterial({ color: '#fff0a0', toneMapped: false, transparent: true })
    const flies = Array.from({ length: N }, () => ({
      x: GARDEN.minX + 1 + Math.random() * (GARDEN.maxX - GARDEN.minX - 2),
      z: GARDEN.minZ + 1 + Math.random() * (GARDEN.maxZ - GARDEN.minZ - 2),
      y: 0.4 + Math.random() * 2.2,
      ph: Math.random() * 10,
      sp: 0.3 + Math.random() * 0.5,
    }))
    return { geo, mat, flies }
  }, [])
  useEffect(() => () => (res.geo.dispose(), res.mat.dispose()), [res])
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    const m = new THREE.Matrix4()
    res.flies.forEach((f, i) => {
      const blink = Math.max(0, Math.sin(t * 2 * f.sp + f.ph))
      const s = 0.4 + blink
      m.makeScale(s, s, s).setPosition(f.x + Math.sin(t * f.sp + f.ph) * 0.8, f.y + Math.sin(t * 0.7 * f.sp + f.ph * 2) * 0.3, f.z + Math.cos(t * f.sp * 0.8 + f.ph) * 0.8)
      ref.current.setMatrixAt(i, m)
    })
    ref.current.instanceMatrix.needsUpdate = true
  })
  return <instancedMesh ref={ref} args={[res.geo, res.mat, N]} frustumCulled={false} />
}
