import { inviteUrl } from './room'
import { exhibition, personById, partnerOf } from '../data/exhibition'
import { store } from '../store'

/** Teks undangan untuk pasangan */
export function inviteText() {
  const me = personById(store.get().settings.person)
  const you = partnerOf(me.id)
  return `${you.name}, aku udah di depan pintu "${exhibition.title}". Masuk bareng yuk 🎟️`
}

export const inviteLink = () => inviteUrl(store.get().roomCode)

/** Tautan WhatsApp berisi teks + tautan undangan */
export const whatsappUrl = () => `https://wa.me/?text=${encodeURIComponent(`${inviteText()}\n${inviteLink()}`)}`

/**
 * Bagikan undangan: lembar bagikan bawaan HP bila ada, selain itu salin ke clipboard.
 * Mengembalikan 'shared' | 'copied' | 'failed'.
 */
export async function shareInvite() {
  const url = inviteLink()
  if (navigator.share && matchMedia('(pointer: coarse)').matches) {
    try {
      await navigator.share({ title: exhibition.title, text: inviteText(), url })
      return 'shared'
    } catch (e) {
      if (e?.name === 'AbortError') return 'failed'
    }
  }
  try {
    await navigator.clipboard.writeText(url)
    return 'copied'
  } catch {
    window.prompt('Salin tautan ini:', url) // clipboard butuh HTTPS / localhost
    return 'copied'
  }
}
