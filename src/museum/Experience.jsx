import { Suspense } from 'react'
import * as THREE from 'three'
import { Canvas } from '@react-three/fiber'
import { useStore } from '../store'
import { getQuality } from '../lib/quality'
import Lighting from './Lighting'
import MuseumRoom from './MuseumRoom'
import Furniture from './Furniture'
import Player from '../components/character/Player'
import Partner from '../components/character/Partner'
import { partnerOf } from '../data/exhibition'
import Gallery from '../components/gallery/Gallery'
import BoothCapture from './BoothCapture'
import ChallengeProps from './ChallengeProps'
import AmbientParticles from './AmbientParticles'
import ExtraProps from './ExtraProps'
import CoopProps from './CoopProps'
import PlayProps from './PlayProps'
import Garden from './Garden'
import Lanterns from './Lanterns'
import Celebration from './Celebration'
import RemotePlayers from '../components/multiplayer/RemotePlayers'
import { SelfBubble } from '../components/multiplayer/ChatBubble'

/**
 * Root scene 3D.
 * Pemuatan bertahap:
 *   1. "Inti" (arsitektur, tekstur, karakter) → di-gate oleh loading screen
 *   2. Galeri (font + thumbnail foto) → dimuat setelah inti siap, per bingkai
 */
export default function Experience() {
  const qualityName = useStore((s) => s.settings.quality)
  const coreReady = useStore((s) => s.coreReady)
  // Modal foto / kuis / puzzle / daftar tantangan menutupi scene → render hanya bila perlu
  const modalOpen = useStore(
    (s) => !!s.openPhotoId || s.activeGame === 'quiz' || s.activeGame === 'puzzle' || s.activeGame === 'timeline' || s.progressOpen || (!!s.duo && s.duo.phase !== 'waiting'),
  )
  // Tab tidak dilihat (pindah tab / layar mati) → berhenti menggambar sama sekali
  const hidden = useStore((s) => s.hidden)
  const together = useStore((s) => s.settings.together)
  const person = useStore((s) => s.settings.person)
  // Pasangan asli sudah di dalam → pendamping otomatis tidak perlu
  const chestOpened = useStore((s) => s.progress.chestOpened)
  const partnerInside = useStore((s) => s.peers.some((p) => p.inside))
  const q = getQuality(qualityName)

  return (
    <Canvas
      className="museum-canvas"
      shadows
      dpr={q.dpr}
      // Hemat baterai: berhenti saat tab tak dilihat; saat modal menutupi layar, render hanya bila perlu
      frameloop={hidden ? 'never' : modalOpen ? 'demand' : 'always'}
      camera={{ fov: 55, near: 0.1, far: 80, position: [0, 2.6, 6] }}
      gl={{ antialias: true, powerPreference: 'default', stencil: false }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping
        gl.toneMappingExposure = 1.0
      }}
    >
      <color attach="background" args={['#14120f']} />
      <BoothCapture />
      <AmbientParticles />
      <Suspense fallback={null}>
        <Lighting />
        <MuseumRoom />
        <Furniture />
        <Player />
        {together && !partnerInside && <Partner personId={partnerOf(person).id} />}
        <RemotePlayers />
        <SelfBubble />
      </Suspense>
      {coreReady && (
        <Suspense fallback={null}>
          <Gallery />
          <ChallengeProps />
          <ExtraProps />
          <CoopProps />
          <PlayProps />
          <Garden />
          <Lanterns />
          {chestOpened && <Celebration />}
        </Suspense>
      )}
    </Canvas>
  )
}
