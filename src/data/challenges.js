/**
 * TANTANGAN & PETI HARTA KARUN
 * ============================
 * Selesaikan ketiga tantangan → peti di tengah aula terbuka dan berisi ucapan.
 * Semua teks di bawah ini contoh — ganti sesukamu.
 *
 * Posisi memakai koordinat yang sama dengan photos.js (meter; lihat denah di museumLayout.js).
 * Progres tersimpan di browser; bisa diulang lewat ⚙ Pengaturan → "Ulangi tantangan".
 */
export const challenges = {
  /** 1. Amplop kecil tersembunyi. Dekati lalu tekan E (atau ketuk tombolnya) untuk mengambil. */
  envelopes: {
    title: 'Temukan amplop tersembunyi',
    hint: 'Ada 5 amplop kecil yang bercahaya di sudut-sudut museum.',
    items: [
      { id: 'amplop-1', position: [-12.6, 0.32, 2.3], note: 'Makasih udah sabar, bahkan di hari-hari aku lagi susah dimengerti.' },
      { id: 'amplop-2', position: [12.6, 0.32, -2.3], note: 'Hal kecil favoritku: dengerin kamu cerita panjang soal harimu kan kan kan.' },
      { id: 'amplop-3', position: [-16.2, 0.32, -10.2], note: 'Hari biasa jadi terasa lebih ringan kalau ada kamu.' },
      { id: 'amplop-4', position: [8.9, 0.68, 0.75], note: 'Duduk dulu sebentar. Pelan-pelan aja, kita nggak buru-buru.' },
      { id: 'amplop-5', position: [4.4, 0.32, 10.5], note: 'alepyu deh pokoknya.' },
    ],
  },

  /** 2. Kuis. `answer` = indeks pilihan yang benar (mulai dari 0). Semua harus benar. */
  quiz: {
    title: 'Kuis: seberapa kenal kita?',
    hint: 'Cari kios kuis di galeri "Awal Cerita".',
    questions: [
      { q: 'Kita pertama kali ketemu di mana?', options: ['Sekolah', 'Kafe', 'Lewat teman'], answer: 2 },
      { q: 'Makanan yang paling sering kita beli bareng?', options: ['Martabak', 'Seblak', 'Bakso'], answer: 2 },
      { q: 'Siapa yang paling sering telat?', options: ['Showi', 'Fasya', 'Dua-duanya'], answer: 2 },
    ],
  },

  /** 3. Puzzle foto 3×3: ketuk dua kepingan untuk menukarnya. `photoId` dari photos.js. */
  puzzle: {
    title: 'Susun foto kenangan',
    hint: 'Cari papan puzzle di galeri "Sampai Hari Ini".',
    photoId: 'gurun-jingga',
    grid: 3,
  },

  /** Peti di tengah aula — isinya ucapan. */
  chest: {
    lockedHint: 'Peti ini terkunci. Selesaikan semua tantangan untuk membukanya.',
    title: 'Happy Anniversary',
    message: [
      'Nggak kerasa ya, udah sejauh ini.',
      'Makasih udah tetap milih aku, di hari yang gampang maupun yang berat.',
      'Aku senang bisa tumbuh bareng kamu. Semoga kita terus saling jaga, saling ingetin, dan tetap banyak ketawa.',
      'Happy anniversarry. Sampai tahun-tahun berikutnya.',
    ],
    from: 'Showi',
  },
}
