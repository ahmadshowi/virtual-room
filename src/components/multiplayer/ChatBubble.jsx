import { useEffect, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import { Html } from '@react-three/drei'
import { useStore } from '../../store'
import { playerState } from '../../lib/playerState'

const SHOW_MS = 6500

/** Balon teks di atas kepala: pesan terakhir dari `sender` ('me' atau id pasangan) */
export function ChatBubble({ sender, y = 2.3 }) {
  const bubble = useStore((s) => s.bubble[sender])
  const typing = useStore((s) => sender !== 'me' && !!s.typing[sender])
  const [shown, setShown] = useState(null)
  useEffect(() => {
    if (!bubble) return
    setShown(bubble)
    const id = setTimeout(() => setShown(null), SHOW_MS + Math.min(5000, bubble.text.length * 40))
    return () => clearTimeout(id)
  }, [bubble])
  if (!shown && !typing) return null
  return (
    <Html position={[0, y, 0]} center zIndexRange={[15, 0]} style={{ pointerEvents: 'none' }}>
      <div className={`bubble ${shown ? '' : 'bubble--typing'}`} key={shown?.n ?? 'typing'}>
        {shown ? shown.text : <span className="bubble__dots" aria-label="sedang mengetik"><i /><i /><i /></span>}
      </div>
    </Html>
  )
}

/** Balon untuk diri sendiri: mengikuti posisi pemain tiap frame */
export function SelfBubble() {
  const ref = useRef()
  useFrame(() => ref.current?.position.set(playerState.position.x, 0, playerState.position.z))
  return (
    <group ref={ref}>
      <ChatBubble sender="me" />
    </group>
  )
}
