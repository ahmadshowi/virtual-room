import { Suspense, useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import Character, { makeBlobTexture } from './Character'
import { resolveCircle, pathClear } from '../../lib/collision'
import { playerState } from '../../lib/playerState'
import { seatBeside, stepSit, sitStart, sitEnd } from '../../lib/seats'
import { emoteById } from '../../lib/emotes'
import { WALK_SPEED, RUN_SPEED, ACCEL, playLocomotion, turnTowards } from '../../lib/locomotion'
import { photos } from '../../data/photos'
import { store, useStore } from '../../store'
import { getQuality } from '../../lib/quality'
import { characterUrlFor } from '../../data/exhibition'

const RADIUS = 0.3
const TURN = 7
const SIDE_GAP = 0.85 // jarak berdiri di samping pemain saat diam
const TRAIL_STEP = 0.3 // jejak pemain direkam tiap 0.3 m (pasti bisa dilewati)
const TRAIL_MAX = 120
const MIRROR_DELAY = 0.35 // jeda sebelum membalas emote pemain
const TELEPORT_DIST = 14

const photoById = Object.fromEntries(photos.map((p) => [p.id, p]))
const _tmp = new THREE.Vector3()
const _target = new THREE.Vector3()

/**
 * Pasangan (mode berdua): menemani pemain. Mengikuti jejak langkah pemain agar tidak
 * tersangkut di pintu, berdiri di sampingnya saat berhenti, ikut menghadap foto,
 * duduk di sebelahnya, membalas emote, dan berpelukan.
 */
export default function Partner({ personId }) {
  const root = useRef()
  const model = useRef()
  const animRef = useRef()
  const blob = useRef()
  const quality = getQuality(useStore((s) => s.settings.quality))
  const url = characterUrlFor(personId)

  const blobTex = useMemo(() => makeBlobTexture(), [])
  useEffect(() => () => blobTex.dispose(), [blobTex])

  const st = useRef({
    pos: new THREE.Vector3(),
    vel: new THREE.Vector3(),
    facing: 0,
    placed: false,
    sit: null,
    trail: [],
    emote: null, // { id, t, delay }
    emoteSeen: 0,
    stuck: 0,
    bestD: Infinity,
  })

  useEffect(() => {
    playerState.partner = st.current.pos
    if (import.meta.env.DEV) window.__partner = st.current
    return () => {
      playerState.partner = null
    }
  }, [])

  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 1 / 20)
    const s = st.current
    const L = playerState
    const playing = store.get().phase === 'playing'
    const lf = L.facing
    const fwdX = -Math.sin(lf)
    const fwdZ = -Math.cos(lf)
    const leftX = -Math.cos(lf)
    const leftZ = Math.sin(lf)

    // Menu / baru masuk: berdiri di samping pemain
    if (!playing || !s.placed) {
      s.pos.set(L.position.x + leftX * -SIDE_GAP, 0, L.position.z + leftZ * -SIDE_GAP)
      resolveCircle(s.pos, RADIUS)
      s.vel.set(0, 0, 0)
      s.facing = lf
      s.sit = null
      s.emote = null
      s.trail.length = 0
      s.placed = playing
      apply(0)
      return
    }

    // Rekam jejak pemain
    const tr = s.trail
    const last = tr[tr.length - 1]
    if (!last || last.distanceToSquared(L.position) > TRAIL_STEP * TRAIL_STEP) {
      tr.push(L.position.clone())
      if (tr.length > TRAIL_MAX) tr.shift()
    }

    const distToLeader = s.pos.distanceTo(L.position)
    if (distToLeader > TELEPORT_DIST) teleportBehind()

    // ------------------------------------------------ tentukan tujuan
    let goal = null // titik tujuan
    let arriveFacing = null // arah hadap setelah sampai
    let onArrive = null

    // Duduk: pemain duduk → duduk di sebelahnya; pemain berdiri → ikut berdiri
    const leaderSeat = L.seat
    if (s.sit && s.sit.mode !== 'out' && (!leaderSeat || leaderSeat.key !== s.sit.forKey)) s.sit = sitEnd(s)
    if (leaderSeat && !s.sit) {
      const seat = seatBeside(leaderSeat)
      goal = seat.standPos
      onArrive = () => {
        s.sit = { ...sitStart(s, seat), forKey: leaderSeat.key }
        s.emote = null
      }
    }

    // Biasa: di belakang-samping saat pemain berjalan, di samping saat pemain diam
    if (!goal) {
      if (L.speed > 0.25) {
        goal = _target.set(L.position.x - fwdX * 0.75 + leftX * 0.45, 0, L.position.z - fwdZ * 0.75 + leftZ * 0.45)
      } else {
        // Sisi yang lebih dekat dengan posisi pasangan sekarang (tidak perlu memutari pemain)
        const near = (s.pos.x - L.position.x) * leftX + (s.pos.z - L.position.z) * leftZ >= 0 ? 1 : -1
        goal = sideSpot(near) ?? sideSpot(-near) ?? _target.set(L.position.x - fwdX * 0.9, 0, L.position.z - fwdZ * 0.9)
        // ikut menghadap foto yang sedang dilihat, atau arah pemain
        const photo = photoById[store.get().nearbyPhotoId]
        arriveFacing = photo ? photo.rotationY + Math.PI : lf
      }
    }

    // ------------------------------------------------ gerak
    if (s.sit) {
      s.vel.set(0, 0, 0)
      stepSit(s, dt)
    } else {
      // Buang titik jejak yang sudah dilewati
      for (let i = tr.length - 2; i >= 0; i--) {
        if (tr[i].distanceToSquared(s.pos) < 0.2) {
          tr.splice(0, i + 1)
          break
        }
      }
      // Jalur lurus bila bebas; selain itu kejar titik jejak terbaru yang terlihat
      let aim = goal
      if (!pathClear(s.pos, goal, RADIUS)) {
        aim = null
        for (let i = tr.length - 1; i >= 0; i--) {
          if (pathClear(s.pos, tr[i], RADIUS)) {
            aim = tr[i]
            break
          }
        }
        // Tidak ada titik jejak yang terlihat → langsung ke tujuan (meluncur di sepanjang penghalang)
        aim ??= goal
      }
      const dx = aim.x - s.pos.x
      const dz = aim.z - s.pos.z
      const d = Math.hypot(dx, dz)
      const finalD = s.pos.distanceTo(goal)
      const maxSpeed = finalD > 3.2 ? RUN_SPEED : WALK_SPEED
      let want = 0
      if (aim !== goal) want = maxSpeed
      else if (finalD > 0.08) want = Math.min(maxSpeed, finalD * 2.4)
      const k = 1 - Math.exp(-ACCEL * dt)
      const vx = d > 1e-4 ? (dx / d) * want : 0
      const vz = d > 1e-4 ? (dz / d) * want : 0
      s.vel.x += (vx - s.vel.x) * k
      s.vel.z += (vz - s.vel.z) * k
      const speed = Math.hypot(s.vel.x, s.vel.z)
      const steps = Math.ceil((speed * dt) / 0.1) || 1
      for (let i = 0; i < steps; i++) {
        s.pos.x += (s.vel.x * dt) / steps
        s.pos.z += (s.vel.z * dt) / steps
        resolveCircle(s.pos, RADIUS)
      }
      // Jaga jarak dari pemain
      const ox = s.pos.x - L.position.x
      const oz = s.pos.z - L.position.z
      const od = Math.hypot(ox, oz)
      if (od < 0.62 && od > 1e-4 && !L.seat) {
        s.pos.x += (ox / od) * (0.62 - od)
        s.pos.z += (oz / od) * (0.62 - od)
        resolveCircle(s.pos, RADIUS)
      }

      if (speed > 0.15) s.facing = turnTowards(s.facing, Math.atan2(-s.vel.x, -s.vel.z), TURN, dt)
      else if (arriveFacing !== null) s.facing = turnTowards(s.facing, arriveFacing, TURN * 0.6, dt)

      if (finalD < 0.12 && speed < 0.3) onArrive?.()

      // Tidak makin dekat ke tujuan selama 2 detik → muncul di belakang pemain
      if (finalD < s.bestD - 0.1 || L.speed > 0.25 || finalD < 1.5) {
        s.bestD = finalD
        s.stuck = 0
      } else s.stuck += dt
      if (s.stuck > 2) teleportBehind()
    }

    // ------------------------------------------------ balas emote pemain
    const le = L.emote
    if (le && le.id !== s.emoteSeen) {
      s.emoteSeen = le.id
      if (distToLeader < 7 && !s.sit) s.emote = { id: le.name, t: 0, delay: MIRROR_DELAY }
    }
    if (s.emote) {
      const e = s.emote
      const def = emoteById[e.id]
      e.t += dt
      const moving = Math.hypot(s.vel.x, s.vel.z) > 0.3
      const done = def.duration > 0 ? e.t > def.duration + e.delay : !le || le.name !== e.id
      if (done || moving || s.sit) s.emote = null
    }

    apply(Math.hypot(s.vel.x, s.vel.z))

    function sideSpot(sign) {
      _tmp.set(L.position.x + leftX * SIDE_GAP * sign, 0, L.position.z + leftZ * SIDE_GAP * sign)
      const probe = _tmp.clone()
      resolveCircle(probe, RADIUS)
      if (probe.distanceToSquared(_tmp) > 1e-4 || !pathClear(L.position, _tmp, RADIUS * 0.8)) return null
      return _target.copy(_tmp)
    }

    function teleportBehind() {
      const p = tr[Math.max(0, tr.length - 5)] ?? L.position
      s.pos.set(p.x, 0, p.z)
      resolveCircle(s.pos, RADIUS)
      s.vel.set(0, 0, 0)
      s.stuck = 0
      s.bestD = Infinity
    }

    function apply(speed) {
      root.current.position.copy(s.pos)
      model.current.rotation.y = s.facing
      if (blob.current) blob.current.position.set(s.pos.x, 0.006, s.pos.z)
      const anim = animRef.current
      if (!anim) return
      if (s.sit && s.sit.mode !== 'out') anim.play('Sit', 1)
      else if (s.emote && s.emote.t > s.emote.delay && speed < 0.3) anim.play(s.emote.id, 1)
      else playLocomotion(anim, speed)
    }
  })

  return (
    <>
      <group ref={root}>
        <group ref={model}>
          <Suspense fallback={null}>
            <Character key={url} url={url} ref={animRef} />
          </Suspense>
        </group>
      </group>
      {!quality.shadows && (
        <mesh ref={blob} rotation-x={-Math.PI / 2} renderOrder={1}>
          <planeGeometry args={[1.1, 1.1]} />
          <meshBasicMaterial map={blobTex} transparent depthWrite={false} toneMapped={false} />
        </mesh>
      )}
    </>
  )
}
