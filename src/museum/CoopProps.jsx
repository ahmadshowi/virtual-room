import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { Text } from '@react-three/drei'
import { coopProps, gameProps } from '../data/museumLayout'
import { exhibition, personById } from '../data/exhibition'
import { challenges } from '../data/challenges'
import { radialTexture } from '../lib/geometry'
import { playerState } from '../lib/playerState'
import { peerStates } from '../lib/net'
import { allDone } from '../lib/progress'
import { playChime } from '../lib/audio'
import { COLORS, DRAW_W, DRAW_H } from '../lib/duo'
import { store, useStore } from '../store'
import { FONT_DISPLAY, FONT_BODY } from '../components/gallery/galleryShared'

/**
 * Properti permainan berdua: tumpuan peti dua kunci, booth "Seberapa Sinkron?", kuda-kuda
 * "Tebak Gambar" (memajang gambar terakhir), dan vas bunga. Semua prosedural, tanpa file model.
 */
export default function CoopProps() {
  const shared = useMemo(() => {
    const glow = radialTexture({ inner: 'rgba(255,255,255,1)', outer: 'rgba(255,255,255,0)' })
    return {
      glow,
      box: new THREE.BoxGeometry(1, 1, 1),
      cyl: new THREE.CylinderGeometry(1, 1, 1, 32),
      plane: new THREE.PlaneGeometry(1, 1),
      brass: new THREE.MeshStandardMaterial({ color: '#c99a45', roughness: 0.28, metalness: 0.9 }),
      wood: new THREE.MeshStandardMaterial({ color: '#7a5032', roughness: 0.6 }),
      woodDark: new THREE.MeshStandardMaterial({ color: '#3d2617', roughness: 0.65 }),
      cream: new THREE.MeshStandardMaterial({ color: '#f1ebe1', roughness: 0.5 }),
      blush: new THREE.MeshStandardMaterial({ color: '#e9c6c4', roughness: 0.55 }),
      ink: new THREE.MeshStandardMaterial({ color: '#1f1c19', roughness: 0.4 }),
    }
  }, [])
  useEffect(() => () => Object.values(shared).forEach((v) => v.dispose?.()), [shared])
  return (
    <group>
      <ChestPlates shared={shared} />
      <SyncBooth shared={shared} />
      <DrawEasel shared={shared} />
      <Vases />
    </group>
  )
}

// ------------------------------------------------------------------ peti dua kunci
const PLATE_R = 0.62 // jarak dari pusat tumpuan yang dihitung "berdiri di atasnya"
const HOLD_S = 1.1 // berapa lama berdua di tumpuan sebelum peti terbuka

function ChestPlates({ shared }) {
  const plates = useStore((s) => s.plates)
  const duo = useStore((s) => s.netStatus === 'online' && s.peers.length > 0)
  const ready = useStore((s) => allDone(s.progress))
  const both = coopProps.plates.every((p) => plates[p.person])
  const hold = useRef(0)
  const fired = useRef(false)
  const timer = useRef(0)

  // Cek posisi kita & pasangan 8× per detik; peti terbuka saat berdua di tumpuan masing-masing
  useFrame((_, dt) => {
    timer.current -= dt
    const st = store.get()
    if (timer.current <= 0) {
      timer.current = 0.12
      const next = {}
      for (const p of coopProps.plates) {
        if (p.person === st.settings.person) next[p.person] = Math.hypot(playerState.position.x - p.x, playerState.position.z - p.z) < PLATE_R
        else {
          const peer = st.peers.find((q) => q.person === p.person)
          const t = peer && peerStates.get(peer.id)?.target
          next[p.person] = !!t && Math.hypot(t[0] - p.x, t[1] - p.z) < PLATE_R
        }
      }
      const cur = st.plates
      if (coopProps.plates.some((p) => !!cur[p.person] !== next[p.person])) store.set({ plates: next })
    }
    const on = coopProps.plates.every((p) => store.get().plates[p.person])
    if (!on || !duo || !ready) {
      hold.current = 0
      fired.current = false
      return
    }
    hold.current += dt
    if (hold.current > HOLD_S && !fired.current && !st.activeGame && !st.duo && st.phase === 'playing') {
      fired.current = true
      playChime([523.25, 659.25, 783.99, 1046.5])
      document.exitPointerLock?.()
      store.set({ activeGame: 'chest', progressOpen: false })
    }
  })

  if (!duo) return null
  return (
    <group>
      {coopProps.plates.map((p) => (
        <Plate key={p.person} plate={p} active={!!plates[p.person]} ready={ready} shared={shared} />
      ))}
      <KeyBeams on={both && ready} />
    </group>
  )
}

function Plate({ plate, active, ready, shared }) {
  const disc = useRef()
  const glow = useRef()
  const ring = useMemo(() => new THREE.TorusGeometry(0.48, 0.035, 10, 48).rotateX(Math.PI / 2), [])
  const discMat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#efe3c8', emissive: '#ffcf7a', emissiveIntensity: 0.1, roughness: 0.4, metalness: 0.2 }), [])
  useEffect(
    () => () => {
      ring.dispose()
      discMat.dispose()
    },
    [ring, discMat],
  )
  const name = personById(plate.person).name
  // Hadap ke peti
  const rotY = Math.atan2(gameProps.chest.x - plate.x, gameProps.chest.z - plate.z)
  useFrame((state, dt) => {
    const t = state.clock.elapsedTime
    const want = active ? 1.6 : ready ? 0.35 + Math.sin(t * 2.2) * 0.15 : 0.08
    discMat.emissiveIntensity += (want - discMat.emissiveIntensity) * Math.min(1, dt * 6)
    glow.current.material.opacity = Math.min(1, discMat.emissiveIntensity * 0.45)
    disc.current.position.y = active ? 0.012 : 0.022
  })
  return (
    <group position={[plate.x, 0, plate.z]}>
      <mesh geometry={ring} material={shared.brass} position-y={0.03} receiveShadow />
      <mesh ref={disc} geometry={shared.cyl} material={discMat} scale={[0.46, 0.03, 0.46]} position-y={0.022} receiveShadow />
      <mesh ref={glow} geometry={shared.plane} rotation-x={-Math.PI / 2} position-y={0.05} scale={2.2} renderOrder={1}>
        <meshBasicMaterial map={shared.glow} color="#ffcf7a" transparent opacity={0} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
      </mesh>
      <Text
        font={FONT_DISPLAY}
        fontSize={0.17}
        color="#6b4a1e"
        anchorX="center"
        anchorY="middle"
        rotation={[-Math.PI / 2, 0, rotY + Math.PI]}
        position={[0, 0.042, 0]}
      >
        {name}
      </Text>
    </group>
  )
}

/** Dua pita cahaya dari tumpuan ke peti saat berdua sudah di posisi */
function KeyBeams({ on }) {
  const mats = useRef([])
  const geos = useMemo(
    () =>
      coopProps.plates.map((p) => {
        const a = new THREE.Vector3(p.x, 0.1, p.z)
        const b = new THREE.Vector3(gameProps.chest.x, 1.2, gameProps.chest.z)
        const mid = a.clone().lerp(b, 0.5).add(new THREE.Vector3(0, 1.1, 0))
        return new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(a, mid, b), 40, 0.025, 8, false)
      }),
    [],
  )
  useEffect(() => () => geos.forEach((g) => g.dispose()), [geos])
  const level = useRef(0)
  useFrame((state, dt) => {
    level.current += ((on ? 1 : 0) - level.current) * Math.min(1, dt * 3)
    const flick = 0.85 + Math.sin(state.clock.elapsedTime * 9) * 0.15
    mats.current.forEach((m) => m && (m.opacity = level.current * flick))
  })
  return geos.map((g, i) => (
    <mesh key={i} geometry={g} renderOrder={3}>
      <meshBasicMaterial ref={(m) => (mats.current[i] = m)} color="#ffd98f" transparent opacity={0} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
    </mesh>
  ))
}

// ------------------------------------------------------------------ booth "Seberapa Sinkron?"
function heartGeo(s, depth) {
  const h = new THREE.Shape()
  h.moveTo(0, -0.9 * s)
  h.bezierCurveTo(-1.1 * s, -0.1 * s, -0.9 * s, 0.85 * s, 0, 0.45 * s)
  h.bezierCurveTo(0.9 * s, 0.85 * s, 1.1 * s, -0.1 * s, 0, -0.9 * s)
  return new THREE.ExtrudeGeometry(h, { depth, bevelEnabled: true, bevelThickness: depth * 0.4, bevelSize: s * 0.08, bevelSegments: 3, curveSegments: 20 }).translate(0, 0, -depth / 2)
}

function SyncBooth({ shared }) {
  const p = coopProps.syncBooth
  const playing = useStore((s) => s.duo?.game === 'sync' && s.duo.phase !== 'waiting')
  const heart = useRef()
  const { arch, heartG, neonMat } = useMemo(
    () => ({
      arch: new THREE.TorusGeometry(1.0, 0.05, 12, 64, Math.PI),
      heartG: heartGeo(0.2, 0.08),
      neonMat: new THREE.MeshBasicMaterial({ color: '#ff8fb0', toneMapped: false }),
    }),
    [],
  )
  useEffect(
    () => () => {
      arch.dispose()
      heartG.dispose()
      neonMat.dispose()
    },
    [arch, heartG, neonMat],
  )
  useFrame((state) => {
    const t = state.clock.elapsedTime
    const beat = playing ? Math.pow(Math.max(0, Math.sin(t * 4.2)), 8) : Math.pow(Math.max(0, Math.sin(t * 2)), 12)
    heart.current.scale.setScalar(1 + beat * 0.18)
    heart.current.rotation.y = Math.sin(t * 0.8) * 0.4
    neonMat.color.setStyle('#ff8fb0').multiplyScalar(0.8 + beat * 0.6)
  })
  return (
    <group position={[p.x, 0, p.z]} rotation-y={p.rotY}>
      {/* panggung kecil */}
      <mesh geometry={shared.box} material={shared.woodDark} scale={[p.w, 0.08, p.d]} position-y={0.04} receiveShadow castShadow />
      <mesh geometry={shared.box} material={shared.brass} scale={[p.w + 0.02, 0.012, p.d + 0.02]} position-y={0.085} />
      {/* lengkung neon di belakang */}
      <mesh geometry={arch} material={neonMat} position={[0, 1.15, -p.d / 2 + 0.12]} />
      <mesh geometry={shared.box} material={shared.ink} scale={[0.05, 1.15, 0.05]} position={[-1.0, 0.6, -p.d / 2 + 0.12]} />
      <mesh geometry={shared.box} material={shared.ink} scale={[0.05, 1.15, 0.05]} position={[1.0, 0.6, -p.d / 2 + 0.12]} />
      <mesh geometry={shared.plane} position={[0, 1.3, -p.d / 2 + 0.1]} scale={[3.2, 2.6, 1]} renderOrder={1}>
        <meshBasicMaterial map={shared.glow} color="#ff7fa6" transparent opacity={0.28} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
      </mesh>
      <Text font={FONT_DISPLAY} fontSize={0.2} color="#ffd6e2" anchorX="center" anchorY="middle" position={[0, 1.62, -p.d / 2 + 0.14]} outlineWidth={0.004} outlineColor="#ff6f98">
        {challenges.sync.title}
      </Text>
      <Text font={FONT_BODY} fontSize={0.045} letterSpacing={0.14} color="#e7cdd5" anchorX="center" anchorY="middle" position={[0, 1.42, -p.d / 2 + 0.14]}>
        JAWAB BARENG · TANPA NGINTIP
      </Text>
      {/* hati berdetak di tengah */}
      <group ref={heart} position={[0, 1.05, -p.d / 2 + 0.2]}>
        <mesh geometry={heartG} material={neonMat} />
      </group>
      {/* dua pedestal dengan tablet, nama di depan */}
      {exhibition.people.map((person, i) => {
        const x = (i === 0 ? -1 : 1) * 0.6
        return (
          <group key={person.id} position={[x, 0.09, 0.05]}>
            <mesh geometry={shared.cyl} material={shared.cream} scale={[0.2, 0.95, 0.2]} position-y={0.475} castShadow />
            <mesh geometry={shared.cyl} material={shared.brass} scale={[0.23, 0.03, 0.23]} position-y={0.96} />
            {/* tablet miring menghadap depan (+Z) */}
            <mesh geometry={shared.box} material={shared.ink} scale={[0.34, 0.02, 0.24]} position-y={1.0} rotation-x={0.5} castShadow />
            <mesh geometry={shared.plane} position={[0, 1.0 + 0.0115 * Math.cos(0.5), 0.0115 * Math.sin(0.5)]} rotation-x={-Math.PI / 2 + 0.5} scale={[0.3, 0.2, 1]}>
              <meshBasicMaterial color={i === 0 ? '#9ec9ff' : '#ffb3c8'} toneMapped={false} />
            </mesh>
            <Text font={FONT_DISPLAY} fontSize={0.09} color="#3a2f26" anchorX="center" anchorY="middle" position={[0, 0.55, 0.205]}>
              {person.name}
            </Text>
          </group>
        )
      })}
    </group>
  )
}

// ------------------------------------------------------------------ kuda-kuda "Tebak Gambar"
function useDrawingTexture() {
  const drawing = useStore((s) => s.lastDrawing)
  const { canvas, tex } = useMemo(() => {
    const canvas = document.createElement('canvas')
    canvas.width = 512
    canvas.height = 384
    const tex = new THREE.CanvasTexture(canvas)
    tex.colorSpace = THREE.SRGBColorSpace
    tex.anisotropy = 4
    return { canvas, tex }
  }, [])
  useEffect(() => () => tex.dispose(), [tex])
  useEffect(() => {
    const ctx = canvas.getContext('2d')
    ctx.fillStyle = '#fbf8f1'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    const k = canvas.width / DRAW_W
    if (drawing?.strokes?.length) {
      ctx.lineCap = 'round'
      ctx.lineJoin = 'round'
      for (const s of drawing.strokes) {
        ctx.strokeStyle = COLORS[s.c] ?? COLORS[0]
        ctx.lineWidth = s.w * k
        ctx.beginPath()
        ctx.moveTo(s.p[0] * k, s.p[1] * k)
        if (s.p.length === 2) ctx.lineTo(s.p[0] * k + 0.1, s.p[1] * k)
        for (let i = 2; i < s.p.length; i += 2) ctx.lineTo(s.p[i] * k, s.p[i + 1] * k)
        ctx.stroke()
      }
    } else {
      // Belum ada gambar: sketsa hati tipis + ajakan
      ctx.strokeStyle = 'rgba(43,36,30,0.25)'
      ctx.lineWidth = 3
      ctx.setLineDash([10, 10])
      ctx.beginPath()
      const cx = canvas.width / 2
      const cy = canvas.height / 2 - 10
      ctx.moveTo(cx, cy + 70)
      ctx.bezierCurveTo(cx - 120, cy - 10, cx - 80, cy - 110, cx, cy - 50)
      ctx.bezierCurveTo(cx + 80, cy - 110, cx + 120, cy - 10, cx, cy + 70)
      ctx.stroke()
    }
    tex.needsUpdate = true
  }, [drawing, canvas, tex])
  return { tex, answer: drawing?.answer }
}

function DrawEasel({ shared }) {
  const p = coopProps.easel
  const { tex, answer } = useDrawingTexture()
  const cw = 1.0
  const ch = (cw * DRAW_H) / DRAW_W
  const cy = 1.35
  const paintMats = useMemo(() => COLORS.slice(1, 5).map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.3 })), [])
  useEffect(() => () => paintMats.forEach((m) => m.dispose()), [paintMats])
  return (
    <group position={[p.x, 0, p.z]} rotation-y={p.rotY}>
      {/* karpet kecil */}
      <mesh geometry={shared.cyl} material={shared.blush} scale={[0.95, 0.01, 0.65]} position={[0, 0.006, 0.15]} receiveShadow />
      {/* kaki kuda-kuda */}
      <mesh geometry={shared.box} material={shared.wood} scale={[0.05, 2.2, 0.05]} position={[-0.5, 1.08, 0.06]} rotation-z={-0.1} castShadow />
      <mesh geometry={shared.box} material={shared.wood} scale={[0.05, 2.2, 0.05]} position={[0.5, 1.08, 0.06]} rotation-z={0.1} castShadow />
      <mesh geometry={shared.box} material={shared.wood} scale={[0.05, 2.0, 0.05]} position={[0, 0.98, -0.38]} rotation-x={-0.32} castShadow />
      <mesh geometry={shared.box} material={shared.wood} scale={[1.15, 0.05, 0.1]} position={[0, cy - ch / 2 - 0.05, 0.1]} castShadow />
      {/* kanvas: gambar terakhir */}
      <mesh geometry={shared.box} material={shared.cream} scale={[cw + 0.06, ch + 0.06, 0.04]} position={[0, cy, 0.06]} castShadow />
      <mesh geometry={shared.plane} scale={[cw, ch, 1]} position={[0, cy, 0.085]}>
        <meshStandardMaterial map={tex} roughness={0.9} emissiveMap={tex} emissive="#ffffff" emissiveIntensity={0.15} />
      </mesh>
      <mesh geometry={shared.box} material={shared.wood} scale={[0.4, 0.05, 0.06]} position={[0, cy + ch / 2 + 0.06, 0.08]} />
      {/* label di bawah kanvas */}
      <Text font={FONT_DISPLAY} fontSize={0.085} color="#2b241e" anchorX="center" anchorY="middle" position={[0, cy - ch / 2 - 0.16, 0.16]}>
        {challenges.draw.title}
      </Text>
      <Text font={FONT_BODY} fontSize={0.032} letterSpacing={0.1} color="#6f6457" anchorX="center" anchorY="middle" position={[0, cy - ch / 2 - 0.24, 0.16]}>
        {answer ? `KARYA TERAKHIR: "${answer.toUpperCase()}"` : 'GAMBAR · TEBAK · GANTIAN'}
      </Text>
      {/* bangku kecil + palet + toples kuas */}
      <group position={[0.75, 0, 0.3]}>
        <mesh geometry={shared.cyl} material={shared.woodDark} scale={[0.2, 0.04, 0.2]} position-y={0.5} castShadow />
        {[0, 1, 2].map((k) => (
          <mesh key={k} geometry={shared.cyl} material={shared.woodDark} scale={[0.02, 0.5, 0.02]} position={[Math.cos((k * Math.PI * 2) / 3) * 0.13, 0.25, Math.sin((k * Math.PI * 2) / 3) * 0.13]} />
        ))}
        <mesh geometry={shared.cyl} material={shared.cream} scale={[0.15, 0.01, 0.11]} position-y={0.53} rotation-y={0.4} />
        {paintMats.map((m, k) => (
          <mesh key={k} geometry={shared.cyl} material={m} scale={[0.025, 0.012, 0.025]} position={[Math.cos(k * 1.4) * 0.08, 0.542, Math.sin(k * 1.4) * 0.055]} />
        ))}
      </group>
      <group position={[-0.72, 0, 0.32]}>
        <mesh geometry={shared.cyl} material={shared.cream} scale={[0.07, 0.16, 0.07]} position-y={0.08} castShadow />
        {[-0.03, 0.01, 0.035].map((x, k) => (
          <group key={k} position={[x, 0.2, 0]} rotation-z={x * 4}>
            <mesh geometry={shared.cyl} material={shared.wood} scale={[0.007, 0.26, 0.007]} />
            <mesh geometry={shared.cyl} material={paintMats[k]} scale={[0.011, 0.04, 0.011]} position-y={0.14} />
          </group>
        ))}
      </group>
    </group>
  )
}

// ------------------------------------------------------------------ vas bunga
const FLOWER_COLORS = ['#f4b6c2', '#e8436a', '#fff1e6', '#f6c667', '#d98bb3']

function Vases() {
  const heads = useRef()
  const stems = useRef()
  const leaves = useRef()
  const { vaseGeo, vaseMat, headGeo, headMat, stemGeo, stemMat, leafGeo, items } = useMemo(() => {
    // Badan vas: profil diputar (lathe)
    const prof = [
      [0, 0],
      [0.13, 0],
      [0.17, 0.12],
      [0.16, 0.32],
      [0.1, 0.5],
      [0.085, 0.58],
      [0.11, 0.64],
    ].map(([x, y]) => new THREE.Vector2(x, y))
    const vaseGeo = new THREE.LatheGeometry(prof, 32)
    const vaseMat = new THREE.MeshStandardMaterial({ color: '#efe6da', roughness: 0.25, metalness: 0.05, side: THREE.DoubleSide })
    const headGeo = new THREE.IcosahedronGeometry(0.06, 1)
    const headMat = new THREE.MeshStandardMaterial({ roughness: 0.6, emissive: '#ffffff', emissiveIntensity: 0.06 })
    const stemGeo = new THREE.CylinderGeometry(0.006, 0.008, 1, 5).translate(0, 0.5, 0)
    const stemMat = new THREE.MeshStandardMaterial({ color: '#4d7a45', roughness: 0.8 })
    const leafGeo = new THREE.SphereGeometry(0.05, 6, 4).scale(1, 0.25, 0.45)
    const items = []
    let seed = 7
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
    coopProps.vases.forEach((v) => {
      for (let k = 0; k < 9; k++) {
        const a = rnd() * Math.PI * 2
        const tilt = 0.12 + rnd() * 0.28
        const len = 0.38 + rnd() * 0.3
        items.push({ v, a, tilt, len, color: FLOWER_COLORS[Math.floor(rnd() * FLOWER_COLORS.length)], s: 0.8 + rnd() * 0.6 })
      }
    })
    return { vaseGeo, vaseMat, headGeo, headMat, stemGeo, stemMat, leafGeo, items }
  }, [])
  useEffect(
    () => () => [vaseGeo, vaseMat, headGeo, headMat, stemGeo, stemMat, leafGeo].forEach((x) => x.dispose()),
    [vaseGeo, vaseMat, headGeo, headMat, stemGeo, stemMat, leafGeo],
  )
  useEffect(() => {
    const m = new THREE.Matrix4()
    const q = new THREE.Quaternion()
    const e = new THREE.Euler()
    const c = new THREE.Color()
    items.forEach((it, i) => {
      const base = new THREE.Vector3(it.v.x, 0.56, it.v.z)
      e.set(Math.cos(it.a) * it.tilt, 0, Math.sin(it.a) * it.tilt)
      q.setFromEuler(e)
      stems.current.setMatrixAt(i, m.compose(base, q, new THREE.Vector3(1, it.len, 1)))
      const tip = new THREE.Vector3(0, it.len, 0).applyQuaternion(q).add(base)
      heads.current.setMatrixAt(i, m.compose(tip, q, new THREE.Vector3(it.s, it.s * 0.8, it.s)))
      heads.current.setColorAt(i, c.set(it.color))
      const mid = new THREE.Vector3(0, it.len * 0.45, 0).applyQuaternion(q).add(base)
      leaves.current.setMatrixAt(i, m.compose(mid, new THREE.Quaternion().setFromEuler(new THREE.Euler(0.3, it.a, 0.5)), new THREE.Vector3(1, 1, 1)))
    })
    for (const r of [stems, heads, leaves]) {
      r.current.instanceMatrix.needsUpdate = true
      r.current.computeBoundingSphere()
    }
    heads.current.instanceColor.needsUpdate = true
  }, [items])
  return (
    <group>
      {coopProps.vases.map((v, i) => (
        <mesh key={i} geometry={vaseGeo} material={vaseMat} position={[v.x, 0, v.z]} castShadow receiveShadow />
      ))}
      <instancedMesh ref={stems} args={[stemGeo, stemMat, items.length]} />
      <instancedMesh ref={leaves} args={[leafGeo, stemMat, items.length]} />
      <instancedMesh ref={heads} args={[headGeo, headMat, items.length]} castShadow />
    </group>
  )
}
