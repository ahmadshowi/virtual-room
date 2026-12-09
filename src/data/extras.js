/**
 * PROPERTI TAMBAHAN
 * =================
 * Isi untuk properti interaktif selain tantangan. Posisinya ada di museumLayout.js (extraProps).
 */
export const extras = {
  /** Pohon harapan (galeri barat): setiap kali didekati + E, satu harapan ditampilkan bergiliran */
  wishes: [
    'Semoga kita selalu punya waktu buat ngobrol, sesibuk apa pun.',
    'Semoga tahun ini lebih banyak jalan-jalan berdua.',
    'Semoga kita tetap jadi tempat pulang satu sama lain.',
    'Semoga sehat terus, biar bisa jajan bareng lama-lama.',
    'Semoga beda pendapatnya makin jarang, baikannya makin cepat.',
    'Semoga mimpi-mimpi kita kesampaian, satu per satu.',
  ],

  /** Meja kenangan (galeri timur): polaroid di atas meja; E membuka salah satunya secara acak */
  memoryTable: {
    photoIds: ['senja-di-lembah', 'medan-warna-merah', 'cakrawala-laut', 'pantai-senja', 'kabut-pagi', 'orbit-emas'],
  },

  /** Air mancur di Taman Bintang: lempar koin (E) → satu "ramalan" acak */
  fortunes: [
    'Minggu ini kalian bakal ketawa bareng sampai sakit perut.',
    'Ada kejutan kecil yang menunggu. Mungkin martabak.',
    'Tahun ini kalian jalan-jalan ke tempat yang belum pernah didatangi.',
    'Doa yang kalian ucapkan diam-diam, pelan-pelan dikabulkan.',
    'Pertengkaran berikutnya selesai lebih cepat dari biasanya.',
    'Seseorang akan bilang "aku kangen" duluan malam ini.',
    'Rezeki lancar, jajan aman.',
    'Kalian akan menemukan lagu baru yang jadi "lagu kita".',
  ],

  /** Tulisan papan neon di atas gramofon (kosongkan untuk memakai nama berdua) */
  neonText: '',
}
