/**
 * TANTANGAN & PETI HARTA KARUN
 * ============================
 * Selesaikan keempat tantangan → peti di tengah aula minta kata rahasia → montase & ucapan.
 * Semua teks di bawah ini contoh — ganti sesukamu.
 *
 * Posisi memakai koordinat yang sama dengan photos.js (meter; lihat denah di museumLayout.js).
 * Progres tersimpan di browser; bisa diulang lewat ⚙ Pengaturan → "Ulangi tantangan".
 */
export const challenges = {
  /**
   * 1. Amplop kecil tersembunyi. Dekati lalu tekan E (atau ketuk tombolnya) untuk mengambil.
   *    Tiap amplop menyimpan satu huruf (`letter`). Gabungan hurufnya = kata rahasia pembuka peti
   *    (lihat `chest.secretWord`). Jumlah amplop harus sama dengan jumlah huruf kata rahasia.
   */
  envelopes: {
    title: 'Temukan amplop tersembunyi',
    hint: 'Ada 5 amplop kecil yang bercahaya. Tiap amplop menyimpan satu huruf.',
    items: [
      { id: 'amplop-1', letter: 'R', position: [-12.6, 0.32, 2.3], note: 'Makasih udah sabar, bahkan di hari-hari aku lagi susah dimengerti.' },
      { id: 'amplop-2', letter: 'U', position: [12.6, 0.32, -2.3], note: 'Hal kecil favoritku: dengerin kamu cerita panjang soal harimu.' },
      { id: 'amplop-3', letter: 'M', position: [-16.2, 0.32, -10.2], note: 'Hari biasa jadi terasa lebih ringan kalau ada kamu.' },
      { id: 'amplop-4', letter: 'A', position: [8.9, 0.68, 0.75], note: 'Duduk dulu sebentar. Pelan-pelan aja, kita nggak buru-buru.' },
      { id: 'amplop-5', letter: 'H', position: [4.4, 0.32, 10.5], note: 'Yang paling aku syukuri tahun ini? Masih kamu.' },
    ],
  },

  /**
   * 4. Garis waktu: ketuk foto sesuai urutan kejadiannya. Tulis `photoIds` URUT dari yang
   *    paling lama — urutan di layar diacak. `caption` (opsional) muncul saat foto berada di
   *    tempatnya; kosongkan untuk memakai judul foto.
   */
  timeline: {
    title: 'Urutkan cerita kita',
    hint: 'Cari meja "Garis Waktu" di Ruang Tengah, di depan foto besar.',
    items: [
      { photoId: 'senja-di-lembah', caption: 'Awal-awal, masih malu-malu.' },
      { photoId: 'medan-warna-merah', caption: 'Bioskop pertama. Filmnya? Nggak ada yang inget.' },
      { photoId: 'cakrawala-laut', caption: 'Liburan pertama berdua.' },
      { photoId: 'malam-pegunungan', caption: 'Bianglala, takut tapi pura-pura berani.' },
      { photoId: 'orbit-emas', caption: 'Wisuda. Kamu ada di barisan depan.' },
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

  /**
   * PERMAINAN BERDUA (butuh pasangan online — lihat README bagian 1b)
   *
   * "Seberapa Sinkron?": kalian menjawab pertanyaan yang sama tanpa saling lihat, lalu jawaban
   * dibuka bersamaan. Tidak ada jawaban benar — yang dihitung hanya sama atau beda.
   */
  sync: {
    title: 'Seberapa Sinkron?',
    hint: 'Booth berdua di galeri "Awal Cerita", dekat pintu.',
    questions: [
      { q: 'Kencan paling berkesan?', options: ['Nonton bioskop', 'Liburan ke pantai', 'Nongkrong malam', 'Naik bianglala'] },
      { q: 'Siapa yang duluan suka?', options: ['Showi', 'Fasya', 'Barengan', 'Masih rahasia'] },
      { q: 'Kalau lagi ngambek, obatnya…', options: ['Dibeliin makanan', 'Dipeluk', 'Didiemin dulu', 'Diajak jalan'] },
      { q: 'Liburan impian berdua?', options: ['Pantai', 'Gunung', 'Kota besar', 'Rebahan di rumah'] },
      { q: 'Yang paling sering bilang "terserah"?', options: ['Showi', 'Fasya', 'Dua-duanya', 'Nggak ada'] },
      { q: 'Lima tahun lagi kita lagi…', options: ['Keliling dunia', 'Punya rumah sendiri', 'Masih pacaran lucu', 'Sibuk ngurus kucing'] },
    ],
    /** Pesan di akhir menurut persentase jawaban yang sama (min = batas bawah) */
    results: [
      { min: 85, title: 'Satu frekuensi', text: 'Ini sih udah kayak satu otak dibagi dua.' },
      { min: 60, title: 'Hampir kompak', text: 'Banyak samanya, sisanya bahan obrolan pas makan nanti.' },
      { min: 30, title: 'Seru-seru beda', text: 'Beda itu wajar. Yang penting tetap ketawa bareng.' },
      { min: 0, title: 'Saling melengkapi', text: 'Katanya yang beda justru saling melengkapi. Katanya.' },
    ],
  },

  /**
   * "Tebak Gambar": satu menggambar di kanvas, satu menebak lewat kolom tebakan. Penggambar memilih
   * satu dari tiga kata acak di bawah. Tebakan dianggap benar bila sama (huruf besar/kecil & tanda
   * baca diabaikan). Isi dengan kenangan kalian supaya makin seru.
   */
  draw: {
    title: 'Tebak Gambar',
    hint: 'Kuda-kuda lukis di galeri "Sampai Hari Ini".',
    words: ['bakso', 'bianglala', 'pantai', 'bioskop', 'kucing', 'martabak', 'gunung', 'hujan', 'kopi', 'motor', 'kue ulang tahun', 'toga', 'senja', 'es krim', 'balon', 'tenda'],
  },

  /**
   * Peti di tengah aula. Setelah semua tantangan selesai, peti minta kata rahasia
   * (huruf-huruf dari amplop). Lalu: montase foto → hitungan hari bersama → surat.
   */
  chest: {
    lockedHint: 'Peti ini terkunci. Selesaikan semua tantangan untuk membukanya.',
    /** Kata rahasia = gabungan huruf amplop (huruf besar, tanpa spasi) */
    secretWord: 'RUMAH',
    lockPrompt: 'Susun huruf dari amplop-amplop tadi.',
    /** Montase sebelum surat: foto (id dari photos.js) + satu kalimat pendek per foto */
    montage: [
      { photoId: 'senja-di-lembah', line: 'Dari malam-malam yang biasa aja,' },
      { photoId: 'cakrawala-laut', line: 'ke tempat-tempat yang dulu cuma wacana,' },
      { photoId: 'gurun-jingga', line: 'sampai hari ini.' },
    ],
    /** Kalimat di atas hitungan hari (angka dihitung otomatis dari exhibition.since) */
    countLabel: 'hari kita jalanin bareng',
    title: 'Happy Anniversary',
    message: [
      'Nggak kerasa ya, udah sejauh ini.',
      'Makasih udah tetap milih aku, di hari yang gampang maupun yang berat.',
      'Aku senang bisa tumbuh bareng kamu. Semoga kita terus saling jaga, saling ingetin, dan tetap banyak ketawa.',
    ],
    /** Baris penutup — kata rahasia ditampilkan besar di bawahnya */
    closing: 'Ke mana pun kita pergi, kamu tetap',
    from: 'Showi',
  },
}
