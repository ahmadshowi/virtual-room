/**
 * Suasana museum: warna & kekuatan cahaya, panel skylight, dan partikel.
 * Dipilih di ⚙ Pengaturan atau tombol matahari/bulan di HUD.
 */
export const AMBIENCE = {
  siang: {
    label: 'Siang',
    hemi: { sky: '#fff4e6', ground: '#8a7a68', intensity: 0.55 },
    room: { color: '#ffdcb4', scale: 1 },
    key: { color: '#fff1e0', intensity: 0.7 },
    panel: { color: '#fff1dc', intensity: 0.85 },
    env: 0.38,
    exposure: 1,
    particles: null,
  },
  senja: {
    label: 'Senja',
    hemi: { sky: '#ffc996', ground: '#6b4636', intensity: 0.42 },
    room: { color: '#ffae6b', scale: 0.92 },
    key: { color: '#ff9452', intensity: 0.8 },
    panel: { color: '#ff9a55', intensity: 0.8 },
    env: 0.3,
    exposure: 0.96,
    particles: 'dust',
  },
  malam: {
    label: 'Malam',
    hemi: { sky: '#8fa6ff', ground: '#231f38', intensity: 0.2 },
    room: { color: '#ffc58a', scale: 0.58 },
    key: { color: '#9fb2ff', intensity: 0.25 },
    panel: { color: '#33417c', intensity: 0.45 },
    env: 0.16,
    exposure: 0.88,
    particles: 'fireflies',
  },
}

export const AMBIENCE_ORDER = ['siang', 'senja', 'malam']
export const getAmbience = (name) => AMBIENCE[name] ?? AMBIENCE.siang
