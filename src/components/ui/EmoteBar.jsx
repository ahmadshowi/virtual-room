import { requestEmote } from '../../store'

/** Tombol dansa di pojok kanan bawah (keyboard: G) */
export default function EmoteBar() {
  return (
    <button className="icon-btn emotes__toggle" onClick={() => requestEmote('Dance')} aria-label="Dansa" title="Dansa (G)">
      <span aria-hidden="true">💃</span>
    </button>
  )
}
