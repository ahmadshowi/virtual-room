import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { Text } from '@react-three/drei'
import { coopProps } from '../data/museumLayout'
import { exhibition } from '../data/exhibition'
import { challenges } from '../data/challenges'
import { radialTexture } from '../lib/geometry'
import { useStore } from '../store'
import { FONT_DISPLAY, FONT_BODY } from '../components/gallery/galleryShared'

/**
 * Properti permainan tambahan: meja "Memori Foto", sudut lesehan "Kartu Cerita", dan podium
 * kuis "Siapa yang Paling…?". Prosedural; posisinya di coopProps (museumLayout.js).
 * Sisi depan = +Z lokal (rotY Math.PI → menghadap utara, membelakangi dinding selatan).
 */
export default function PlayProps() {
  const shared = useMemo(
    () => ({
      glow: radialTexture({ inner: 'rgba(255,255,255,1)', outer: 'rgba(255,255,255,0)' }),
      box: new THREE.BoxGeometry(1, 1, 1),
      cyl: new THREE.CylinderGeometry(1, 1, 1, 28),
      sphere: new THREE.SphereGeometry(1, 16, 12),
      plane: new THREE.PlaneGeometry(1, 1),
      brass: new THREE.MeshStandardMaterial({ color: '#c99a45', roughness: 0.28, metalness: 0.9 }),
      wood: new THREE.MeshStandardMaterial({ color: '#7a5032', roughness: 0.6 }),
      woodDark: new THREE.MeshStandardMaterial({ color: '#3d2617', roughness: 0.65 }),
      cream: new THREE.MeshStandardMaterial({ color: '#f1ebe1', roughness: 0.5 }),
      ink: new THREE.MeshStandardMaterial({ color: '#1f1c19', roughness: 0.4 }),
      cardBack: new THREE.MeshStandardMaterial({ color: '#4a3128', roughness: 0.55 }),
    }),
    [],
  )
  useEffect(() => () => Object.values(shared).forEach((v) => v.dispose?.()), [shared])
  return (
    <group>
      <MemoryTable shared={shared} />
      <CardsNook shared={shared} />
      <WhoPodium shared={shared} />
    </group>
  )
}

function Sign({ title, sub, z, y = 1.75, color = '#f6e3c1', outline = '#8a5a2b' }) {
  return (
    <group position={[0, y, z]}>
      <Text font={FONT_DISPLAY} fontSize={0.19} color={color} anchorX="center" anchorY="middle" outlineWidth={0.004} outlineColor={outline}>
        {title}
      </Text>
      <Text font={FONT_BODY} fontSize={0.042} letterSpacing={0.14} color="#cdbfae" anchorX="center" anchorY="middle" position={[0, -0.19, 0]}>
        {sub}
      </Text>
    </group>
  )
}

// ------------------------------------------------------------------ Memori Foto
function MemoryTable({ shared }) {
  const p = coopProps.memoryTable
  const cards = useRef([])
  const flip = useRef({ i: 0, t: 0 })
  // Satu kartu sesekali terbuka-tertutup, biar mejanya terasa "hidup"
  useFrame((_, dt) => {
    const f = flip.current
    f.t += dt
    if (f.t > 3.2) {
      f.t = 0
      f.i = Math.floor(Math.random() * 16)
    }
    cards.current.forEach((c, k) => {
      if (!c) return
      const target = k === f.i && f.t > 0.3 && f.t < 2.2 ? Math.PI : 0
      c.rotation.z += (target - c.rotation.z) * Math.min(1, dt * 8)
      c.position.y = 0.795 + Math.sin(Math.min(1, Math.abs(c.rotation.z) / Math.PI) * Math.PI) * 0.06
    })
  })
  const legs = [
    [-p.w / 2 + 0.08, -p.d / 2 + 0.08],
    [p.w / 2 - 0.08, -p.d / 2 + 0.08],
    [-p.w / 2 + 0.08, p.d / 2 - 0.08],
    [p.w / 2 - 0.08, p.d / 2 - 0.08],
  ]
  return (
    <group position={[p.x, 0, p.z]} rotation-y={p.rotY}>
      <mesh geometry={shared.box} material={shared.wood} scale={[p.w, 0.05, p.d]} position-y={0.75} castShadow receiveShadow />
      <mesh geometry={shared.box} material={shared.brass} scale={[p.w + 0.01, 0.012, p.d + 0.01]} position-y={0.725} />
      {legs.map(([x, z], k) => (
        <mesh key={k} geometry={shared.box} material={shared.woodDark} scale={[0.06, 0.72, 0.06]} position={[x, 0.36, z]} castShadow />
      ))}
      {/* 4×4 kartu tertutup */}
      {Array.from({ length: 16 }, (_, k) => {
        const cx = ((k % 4) - 1.5) * 0.24
        const cz = (Math.floor(k / 4) - 1.5) * 0.18
        return (
          <group key={k} ref={(g) => (cards.current[k] = g)} position={[cx, 0.795, cz]}>
            <mesh geometry={shared.box} material={shared.cardBack} scale={[0.17, 0.012, 0.13]} castShadow />
            <mesh geometry={shared.box} material={shared.brass} scale={[0.12, 0.014, 0.08]} />
            <mesh geometry={shared.box} material={shared.cream} scale={[0.165, 0.004, 0.125]} position-y={-0.008} />
          </group>
        )
      })}
      {/* papan nama di belakang meja */}
      <mesh geometry={shared.box} material={shared.woodDark} scale={[1.2, 0.48, 0.04]} position={[0, 1.65, -p.d / 2 - 0.08]} castShadow />
      <mesh geometry={shared.box} material={shared.brass} scale={[0.03, 1.2, 0.03]} position={[-0.5, 0.85, -p.d / 2 - 0.1]} />
      <mesh geometry={shared.box} material={shared.brass} scale={[0.03, 1.2, 0.03]} position={[0.5, 0.85, -p.d / 2 - 0.1]} />
      <Sign title={challenges.memory.title} sub="CARI PASANGAN FOTONYA" z={-p.d / 2 - 0.055} y={1.68} />
    </group>
  )
}

// ------------------------------------------------------------------ Kartu Cerita
function CardsNook({ shared }) {
  const p = coopProps.cardsNook
  const flame = useRef()
  const glow = useRef()
  const { rugMat, cushionA, cushionB, flameMat } = useMemo(
    () => ({
      rugMat: new THREE.MeshStandardMaterial({ color: '#a8553f', roughness: 0.95 }),
      cushionA: new THREE.MeshStandardMaterial({ color: '#7fa3d8', roughness: 0.85 }),
      cushionB: new THREE.MeshStandardMaterial({ color: '#e69aae', roughness: 0.85 }),
      flameMat: new THREE.MeshBasicMaterial({ color: '#ffd89a', toneMapped: false }),
    }),
    [],
  )
  useEffect(() => () => [rugMat, cushionA, cushionB, flameMat].forEach((m) => m.dispose()), [rugMat, cushionA, cushionB, flameMat])
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    const f = 1 + Math.sin(t * 9) * 0.08 + Math.sin(t * 17) * 0.05
    flame.current.scale.set(0.018, 0.04 * f, 0.018)
    glow.current.scale.setScalar(0.55 * f)
  })
  const tones = ['#c9566f', '#e0a33a', '#3d4178', '#2f7f86']
  return (
    <group position={[p.x, 0, p.z]} rotation-y={p.rotY}>
      {/* karpet bundar */}
      <mesh geometry={shared.cyl} material={rugMat} scale={[0.8, 0.015, 0.8]} position-y={0.008} receiveShadow />
      <mesh geometry={shared.cyl} material={shared.brass} scale={[0.82, 0.006, 0.82]} position-y={0.003} />
      {/* meja rendah */}
      <mesh geometry={shared.cyl} material={shared.wood} scale={[0.36, 0.04, 0.36]} position-y={0.34} castShadow receiveShadow />
      <mesh geometry={shared.cyl} material={shared.woodDark} scale={[0.06, 0.32, 0.06]} position-y={0.16} />
      {/* tumpukan kartu + kartu terbuka */}
      {[0, 1, 2, 3, 4].map((k) => (
        <mesh key={k} geometry={shared.box} material={shared.cardBack} scale={[0.1, 0.006, 0.15]} position={[-0.12, 0.365 + k * 0.007, 0.02]} rotation-y={k * 0.06} />
      ))}
      {tones.map((c, k) => (
        <mesh key={c} geometry={shared.box} scale={[0.1, 0.005, 0.15]} position={[0.06 + k * 0.035, 0.364 + k * 0.002, 0.08 - k * 0.02]} rotation-y={-0.5 + k * 0.28}>
          <meshStandardMaterial color={c} roughness={0.5} />
        </mesh>
      ))}
      {/* lilin */}
      <mesh geometry={shared.cyl} material={shared.cream} scale={[0.03, 0.08, 0.03]} position={[0.16, 0.4, -0.14]} />
      <mesh ref={flame} geometry={shared.sphere} material={flameMat} position={[0.16, 0.465, -0.14]} />
      <mesh ref={glow} geometry={shared.plane} position={[0.16, 0.47, -0.14]} renderOrder={2}>
        <meshBasicMaterial map={shared.glow} color="#ffb060" transparent opacity={0.6} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
      </mesh>
      {/* dua bantal duduk */}
      <mesh geometry={shared.cyl} material={cushionA} scale={[0.26, 0.1, 0.26]} position={[-0.58, 0.06, 0.05]} castShadow />
      <mesh geometry={shared.cyl} material={cushionB} scale={[0.26, 0.1, 0.26]} position={[0.58, 0.06, 0.05]} castShadow />
      {/* papan nama di dinding belakang */}
      <mesh geometry={shared.box} material={shared.woodDark} scale={[1.5, 0.5, 0.04]} position={[0, 1.66, -p.d / 2 - 1.1]} castShadow />
      <mesh geometry={shared.box} material={shared.brass} scale={[1.53, 0.53, 0.02]} position={[0, 1.66, -p.d / 2 - 1.125]} />
      <Sign title={challenges.cards.title} sub="AMBIL KARTU · CERITA BERGANTIAN" z={-p.d / 2 - 1.075} y={1.7} color="#ffe3c4" outline="#a8553f" />
    </group>
  )
}

// ------------------------------------------------------------------ Siapa yang Paling…?
const BULBS = 14

function WhoPodium({ shared }) {
  const p = coopProps.whoPodium
  const playing = useStore((s) => s.duo?.game === 'who' && s.duo.phase !== 'waiting')
  const bulbs = useRef()
  const btns = useRef([])
  const { bulbMat, btnMats, front } = useMemo(
    () => ({
      bulbMat: new THREE.MeshBasicMaterial({ toneMapped: false }),
      btnMats: [new THREE.MeshBasicMaterial({ color: '#6aa7ff', toneMapped: false }), new THREE.MeshBasicMaterial({ color: '#ff7aa2', toneMapped: false })],
      front: new THREE.MeshStandardMaterial({ color: '#2b2140', roughness: 0.45 }),
    }),
    [],
  )
  useEffect(() => () => [bulbMat, front, ...btnMats].forEach((m) => m.dispose()), [bulbMat, btnMats, front])
  const c = useMemo(() => new THREE.Color(), [])
  useEffect(() => {
    const m = new THREE.Matrix4()
    for (let k = 0; k < BULBS; k++) {
      m.makeScale(0.022, 0.022, 0.022).setPosition(-p.w / 2 + 0.06 + (k / (BULBS - 1)) * (p.w - 0.12), 0.97, p.d / 2 + 0.012)
      bulbs.current.setMatrixAt(k, m)
      bulbs.current.setColorAt(k, c.set('#ffd98a'))
    }
    bulbs.current.instanceMatrix.needsUpdate = true
  }, [p, c])
  // Lampu kejar-kejaran ala acara kuis; lebih cepat saat sedang dimainkan
  useFrame(({ clock }) => {
    const t = clock.elapsedTime * (playing ? 9 : 4)
    for (let k = 0; k < BULBS; k++) {
      const on = (Math.floor(t) + k) % 3 === 0
      bulbs.current.setColorAt(k, c.set('#ffd98a').multiplyScalar(on ? 1 : 0.25))
    }
    bulbs.current.instanceColor.needsUpdate = true
    btns.current.forEach((b, i) => {
      if (!b) return
      const pulse = playing ? 0.6 + 0.4 * Math.sin(clock.elapsedTime * 6 + i * Math.PI) : 0.85
      btnMats[i].color.set(i === 0 ? '#6aa7ff' : '#ff7aa2').multiplyScalar(pulse)
    })
  })
  return (
    <group position={[p.x, 0, p.z]} rotation-y={p.rotY}>
      {/* meja podium */}
      <mesh geometry={shared.box} material={front} scale={[p.w, 1.0, p.d]} position-y={0.5} castShadow receiveShadow />
      <mesh geometry={shared.box} material={shared.brass} scale={[p.w + 0.04, 0.04, p.d + 0.04]} position-y={1.02} castShadow />
      <mesh geometry={shared.box} material={shared.brass} scale={[p.w + 0.02, 0.05, p.d + 0.02]} position-y={0.025} />
      <instancedMesh ref={bulbs} args={[shared.sphere, bulbMat, BULBS]} frustumCulled={false} />
      {exhibition.people.map((person, i) => {
        const x = (i === 0 ? -1 : 1) * 0.38
        return (
          <group key={person.id} position={[x, 1.04, 0]}>
            <mesh geometry={shared.cyl} material={shared.ink} scale={[0.15, 0.04, 0.15]} position-y={0.02} />
            <mesh ref={(m) => (btns.current[i] = m)} geometry={shared.sphere} material={btnMats[i]} scale={[0.12, 0.06, 0.12]} position-y={0.05} />
            <Text font={FONT_DISPLAY} fontSize={0.1} color="#fff1d6" anchorX="center" anchorY="middle" position={[0, -0.32, p.d / 2 + 0.006]}>
              {person.name}
            </Text>
          </group>
        )
      })}
      {/* papan judul di belakang */}
      <mesh geometry={shared.box} material={front} scale={[1.7, 0.5, 0.05]} position={[0, 1.78, -p.d / 2 - 0.15]} castShadow />
      <mesh geometry={shared.box} material={shared.brass} scale={[0.04, 1.6, 0.04]} position={[-0.7, 0.8, -p.d / 2 - 0.15]} />
      <mesh geometry={shared.box} material={shared.brass} scale={[0.04, 1.6, 0.04]} position={[0.7, 0.8, -p.d / 2 - 0.15]} />
      <Sign title={challenges.who.title} sub="PILIH SATU NAMA · BUKA BARENG" z={-p.d / 2 - 0.12} y={1.82} color="#ffe6a8" outline="#5a3d8a" />
    </group>
  )
}
