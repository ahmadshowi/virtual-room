import { photos } from '../../data/photos'
import { store, useStore, updateSettings } from '../../store'
import { unlockPointer, openPhoto } from '../../hooks/useGameControls'
import ControlsList from './ControlsList'
import EmoteBar from './EmoteBar'
import { ProgressChip, useThingPrompt } from './ChallengeUI'
import { interact } from '../../lib/challengeActions'
import TouchControls from './TouchControls'
import { IconSound, IconMute, IconSettings, IconExit, IconEye, IconSeat, IconCamera, IconSun, IconSunset, IconMoon, IconFilm, IconLantern } from './icons'
import { AMBIENCE, AMBIENCE_ORDER } from '../../lib/ambience'
import { PartnerChip, ChatButton } from '../multiplayer/Together'
import { startTour } from '../../lib/tourPath'

const byId = Object.fromEntries(photos.map((p) => [p.id, p]))

export default function HUD({ stageRef }) {
  const room = useStore((s) => s.room)
  const nearby = useStore((s) => s.nearbyPhotoId)
  const modalOpen = useStore((s) => !!s.openPhotoId)
  const locked = useStore((s) => s.pointerLocked)
  const settingsOpen = useStore((s) => s.settingsOpen)
  const helpHidden = useStore((s) => s.helpHidden)
  const sound = useStore((s) => s.settings.sound)
  const ambience = useStore((s) => s.settings.ambience)
  const touch = useStore((s) => s.touch)
  const nearbySeat = useStore((s) => s.nearbySeat)
  const seated = useStore((s) => s.seated)
  const nearbyThing = useStore((s) => s.nearbyThing)
  const thingPrompt = useThingPrompt()

  const nearbyPhoto = nearby ? byId[nearby] : null
  const gameOpen = useStore((s) => !!s.activeGame || s.progressOpen || !!s.duo || s.lanternOpen)
  const overlayOpen = modalOpen || settingsOpen || gameOpen

  return (
    <div className={`hud ${overlayOpen ? 'hud--dimmed' : ''} ${touch ? 'hud--touch' : ''}`}>
      <div className="hud__room">
        <span className="hud__room-name">{room}</span>
      </div>
      <div className="hud__progress">
        <ProgressChip />
        <PartnerChip />
      </div>

      <div className="hud__actions">
        <ChatButton />
        <button
          className="icon-btn"
          onClick={() => updateSettings({ ambience: AMBIENCE_ORDER[(AMBIENCE_ORDER.indexOf(ambience) + 1) % AMBIENCE_ORDER.length] })}
          aria-label={`Suasana: ${AMBIENCE[ambience]?.label ?? 'Siang'} (ganti)`}
          title={`Suasana: ${AMBIENCE[ambience]?.label ?? 'Siang'}`}
        >
          {ambience === 'malam' ? <IconMoon /> : ambience === 'senja' ? <IconSunset /> : <IconSun />}
        </button>
        <button
          className="icon-btn"
          onClick={() => updateSettings({ sound: !sound })}
          aria-label={sound ? 'Matikan suara' : 'Nyalakan suara'}
          title={sound ? 'Matikan suara' : 'Nyalakan suara'}
        >
          {sound ? <IconSound /> : <IconMute />}
        </button>
        <button
          className="icon-btn"
          onClick={() => {
            unlockPointer()
            store.set({ settingsOpen: true })
          }}
          aria-label="Pengaturan"
          title="Pengaturan"
        >
          <IconSettings />
        </button>
        <button
          className="icon-btn"
          onClick={() => {
            unlockPointer()
            store.set({ phase: 'menu', settingsOpen: false, openPhotoId: null, nearbyPhotoId: null, seated: false, booth: false })
          }}
          aria-label="Keluar ke pintu masuk"
          title="Keluar ke pintu masuk"
        >
          <IconExit />
        </button>
      </div>

      {touch && <TouchControls stageRef={stageRef} />}

      <div className="hud__tools">
        <button
          className="icon-btn hud__tool"
          onClick={() => {
            unlockPointer()
            store.set({ booth: true, boothPhoto: null })
          }}
          aria-label="Photo booth"
          title="Photo booth (P)"
        >
          <IconCamera />
        </button>
        <button
          className="icon-btn hud__tool"
          onClick={() => {
            unlockPointer()
            store.set({ lanternOpen: true })
          }}
          aria-label="Lepas lampion harapan"
          title="Lepas lampion harapan"
        >
          <IconLantern />
        </button>
        <button className="icon-btn hud__tool" onClick={startTour} aria-label="Tur sinematik (mode rekam)" title="Tur sinematik · mode rekam">
          <IconFilm />
        </button>
        <EmoteBar />
      </div>

      {touch && !helpHidden && !overlayOpen && (
        <div className="hud__touch-hint">Joystick untuk jalan · geser layar untuk melihat</div>
      )}

      {!touch && !helpHidden && (
        <div className="hud__help">
          <ControlsList compact />
          <span className="hud__help-hint">
            <kbd>H</kbd> sembunyikan
          </span>
        </div>
      )}

      {!touch && !locked && !overlayOpen && <div className="hud__lock-hint">Klik layar untuk mengendalikan kamera dengan mouse</div>}

      {thingPrompt && !overlayOpen && (
        <button className="prompt prompt--gold" onClick={() => interact(nearbyThing)}>
          <kbd>{touch ? '✦' : 'E'}</kbd>
          <span className="prompt__text">
            <span className="prompt__action">{thingPrompt.action}</span>
            <span className="prompt__title">{thingPrompt.title}</span>
          </span>
        </button>
      )}

      {!thingPrompt && !seated && nearbySeat && !overlayOpen && (
        <button className="prompt" onClick={() => store.set({ seated: true })}>
          <kbd>{touch ? <IconSeat /> : 'E'}</kbd>
          <span className="prompt__text">
            <span className="prompt__action">Duduk</span>
            <span className="prompt__title">Istirahat sebentar di bangku</span>
          </span>
        </button>
      )}

      {!thingPrompt && seated && !nearbyPhoto && !overlayOpen && (
        <button className="prompt" onClick={() => store.set({ seated: false })}>
          <kbd>{touch ? <IconSeat /> : 'E'}</kbd>
          <span className="prompt__text">
            <span className="prompt__action">Berdiri</span>
            <span className="prompt__title">{touch ? 'atau gerakkan joystick' : 'atau tekan W A S D'}</span>
          </span>
        </button>
      )}

      {nearbyPhoto && !overlayOpen && !thingPrompt && !(!seated && nearbySeat) && (
        <button className="prompt" onClick={() => openPhoto(nearbyPhoto.id)}>
          <kbd>{touch ? <IconEye /> : 'E'}</kbd>
          <span className="prompt__text">
            <span className="prompt__action">Lihat foto</span>
            <span className="prompt__title">{nearbyPhoto.title}</span>
          </span>
        </button>
      )}
    </div>
  )
}
