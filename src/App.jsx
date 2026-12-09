import { useEffect, useRef } from 'react'
import Experience from './museum/Experience'
import LoadingScreen from './components/ui/LoadingScreen'
import TicketIntro from './components/ui/TicketIntro'
import HUD from './components/ui/HUD'
import PhotoModal from './components/ui/PhotoModal'
import SettingsPanel from './components/ui/SettingsPanel'
import FpsCounter from './components/ui/FpsCounter'
import PhotoBooth from './components/ui/PhotoBooth'
import IntroOverlay from './components/ui/IntroOverlay'
import { ProgressPanel, Toast, QuizGame, PuzzleGame, TimelineGame, ChestReveal } from './components/ui/ChallengeUI'
import { ChatPanel } from './components/multiplayer/Together'
import DuoGames from './components/duo/DuoGames'
import { TourOverlay, LanternPanel } from './components/ui/Moments'
import { loadLanterns } from './lib/lanterns'
import { connect } from './lib/net'
import { store, useStore, canControl } from './store'
import { installInput } from './lib/input'
import { setAudioEnabled } from './lib/audio'
import { preloadFullPhotos } from './lib/preload'
import { preloadMusic, setMusicEnabled, setMusicTrack } from './lib/music'
import { useGameControls, lockPointer } from './hooks/useGameControls'

installInput()

export default function App() {
  const stageRef = useRef(null)
  const phase = useStore((s) => s.phase)
  const sound = useStore((s) => s.settings.sound)
  const music = useStore((s) => s.settings.music)
  const showFps = useStore((s) => s.settings.showFps)
  const booth = useStore((s) => s.booth)
  const roomKey = useStore((s) => s.roomKey)
  const chestOpen = useStore((s) => s.activeGame === 'chest')
  const tour = useStore((s) => !!s.tour)

  useGameControls(stageRef)
  useEffect(() => setAudioEnabled(sound), [sound])
  useEffect(() => setMusicEnabled(sound && music), [sound, music])

  // Foto resolusi penuh diunduh di latar belakang setelah museum siap
  const coreReady = useStore((s) => s.coreReady)
  useEffect(() => {
    if (coreReady) preloadFullPhotos()
  }, [coreReady])

  // Lagu per ruangan / lagu khusus saat peti dibuka
  useEffect(() => setMusicTrack(chestOpen ? 'chest' : roomKey), [roomKey, chestOpen])

  // Berdua online: tersambung sejak tiket (lobi) supaya tahu pasangan sudah datang atau belum
  useEffect(() => {
    if (phase === 'menu' || phase === 'playing') {
      loadLanterns()
      connect()
    }
  }, [phase])

  // Siapkan player musik sejak intro, supaya bisa langsung berbunyi saat layar diketuk
  useEffect(() => {
    if (phase === 'intro' || phase === 'menu') preloadMusic()
  }, [phase])

  // Tab tidak dilihat → render 3D dijeda (lihat Experience.jsx)
  useEffect(() => {
    const onVis = () => store.set({ hidden: document.hidden })
    document.addEventListener('visibilitychange', onVis)
    return () => document.removeEventListener('visibilitychange', onVis)
  }, [])

  // Laptop layar sentuh: ikuti input yang terakhir dipakai (jari atau mouse)
  useEffect(() => {
    const onPointer = (e) => {
      if (e.pointerType === 'touch') store.set({ touch: true })
      else if (e.pointerType === 'mouse') store.set({ touch: false })
    }
    window.addEventListener('pointerdown', onPointer, true)
    return () => window.removeEventListener('pointerdown', onPointer, true)
  }, [])

  // Klik di area 3D → kunci kursor untuk kontrol kamera
  const onStagePointerDown = (e) => {
    if (e.pointerType !== 'touch' && canControl()) lockPointer(stageRef.current)
  }

  return (
    <div className="app">
      <div ref={stageRef} className="stage" onPointerDown={onStagePointerDown}>
        <Experience />
      </div>

      {phase === 'loading' && <LoadingScreen />}
      {phase === 'intro' && <IntroOverlay />}
      {phase === 'menu' && <TicketIntro stageRef={stageRef} />}
      {phase === 'playing' && !booth && !tour && <HUD stageRef={stageRef} />}
      {phase === 'playing' && <PhotoBooth />}
      {phase === 'playing' && (
        <>
          <ProgressPanel />
          <QuizGame />
          <PuzzleGame />
          <TimelineGame />
          <ChestReveal />
          <DuoGames />
          <LanternPanel />
          <TourOverlay />
          {!tour && <Toast />}
        </>
      )}
      {(phase === 'menu' || phase === 'playing') && !tour && <ChatPanel />}
      <PhotoModal stageRef={stageRef} />
      <SettingsPanel />
      {showFps && <FpsCounter />}
    </div>
  )
}

// Untuk debugging di console browser: window.__museum.get()
if (import.meta.env.DEV) window.__museum = store
