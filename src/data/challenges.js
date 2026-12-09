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
   * "Siapa yang Paling…?": tiap pertanyaan dijawab dengan memilih salah satu nama (diam-diam),
   * lalu dibuka bersamaan. Seru buat konten — tulis yang lucu-lucu.
   */
  who: {
    title: 'Siapa yang Paling…?',
    hint: 'Podium dua tombol di sisi kiri Ruang Tengah.',
    questions: [
      'Siapa yang paling sering telat?',
      'Siapa yang paling gampang ngambek?',
      'Siapa yang duluan bilang sayang?',
      'Siapa yang paling boros jajan?',
      'Siapa yang paling sering bilang "terserah"?',
      'Siapa yang paling romantis?',
      'Siapa yang paling cepat ketiduran pas telponan?',
      'Siapa yang paling sering minta maaf duluan?',
    ],
    results: [
      { min: 85, title: 'Kompak parah', text: 'Kalian sepakat soal siapa yang paling begini-begitu. Nggak ada yang bisa ngeles.' },
      { min: 60, title: 'Lumayan sepakat', text: 'Sebagian besar setuju. Sisanya? Silakan debat dengan damai.' },
      { min: 30, title: 'Ada yang nggak ngaku', text: 'Hmm, kayaknya ada yang belum mau mengakui sesuatu.' },
      { min: 0, title: 'Beda versi', text: 'Dua orang, dua versi cerita. Justru itu serunya.' },
    ],
  },

  /**
   * "Memori Foto": kartu tertutup berisi foto kalian, cari pasangannya. Berdua: bergiliran,
   * dapat pasangan = boleh lanjut. Sendiri juga bisa. `photoIds` = 8 foto dari photos.js.
   */
  memory: {
    title: 'Memori Foto',
    hint: 'Meja kartu di galeri "Awal Cerita", dekat pintu masuk.',
    photoIds: ['senja-di-lembah', 'medan-warna-merah', 'cakrawala-laut', 'malam-pegunungan', 'orbit-emas', 'gurun-jingga', 'kabut-pagi', 'pantai-senja'],
  },

  /**
   * "Kartu Cerita": ambil kartu bergantian, jawab pertanyaannya sambil ngobrol (atau lewat chat).
   * Bisa dimainkan sendiri. Kategori bebas — warnanya di DuoGames (CARD_TONE).
   */
  cards: {
    title: 'Kartu Cerita',
    hint: 'Meja rendah & bantal duduk di galeri "Sampai Hari Ini", dekat pintu masuk.',
    deck: [
      { cat: 'Manis', text: 'Kapan pertama kali kamu sadar suka sama aku?' },
      { cat: 'Manis', text: 'Hal kecil dari aku yang diam-diam kamu suka?' },
      { cat: 'Manis', text: 'Momen kita yang pengin kamu ulang sekali lagi?' },
      { cat: 'Manis', text: 'Lagu yang selalu bikin kamu inget aku?' },
      { cat: 'Manis', text: 'Kapan kamu paling merasa disayang sama aku?' },
      { cat: 'Manis', text: 'Kesan pertamamu waktu kita pertama ketemu?' },
      { cat: 'Lucu', text: 'Kebiasaan anehku yang paling kamu hafal?' },
      { cat: 'Lucu', text: 'Momen paling malu-maluin waktu kita jalan bareng?' },
      { cat: 'Lucu', text: 'Kalau aku jadi makanan, aku makanan apa? Kenapa?' },
      { cat: 'Lucu', text: 'Siapa yang bakal menang kalau kita lomba diem-dieman?' },
      { cat: 'Lucu', text: 'Tiruin cara aku ngambek. Sekarang.' },
      { cat: 'Lucu', text: 'Chat paling random yang pernah aku kirim?' },
      { cat: 'Dalam', text: 'Hal apa yang paling kamu takutin soal hubungan kita?' },
      { cat: 'Dalam', text: 'Apa yang bikin kamu bertahan di hari-hari kita lagi susah?' },
      { cat: 'Dalam', text: 'Satu hal yang pengin kamu aku lebih ngerti soal kamu?' },
      { cat: 'Dalam', text: 'Kapan terakhir kali kamu nangis, dan kenapa?' },
      { cat: 'Dalam', text: 'Apa arti "rumah" buat kamu?' },
      { cat: 'Dalam', text: 'Kebiasaan kita yang menurutmu perlu diperbaiki bareng?' },
      { cat: 'Masa depan', text: 'Rumah impian kita kayak gimana?' },
      { cat: 'Masa depan', text: 'Tempat yang wajib kita datangi berdua sebelum umur 30?' },
      { cat: 'Masa depan', text: 'Satu kebiasaan baru yang pengin kita mulai tahun ini?' },
      { cat: 'Masa depan', text: 'Kalau punya hari libur seminggu penuh, mau ngapain berdua?' },
      { cat: 'Masa depan', text: 'Lima tahun lagi, kamu bayangin kita lagi di mana?' },
      { cat: 'Masa depan', text: 'Tradisi kecil apa yang pengin kita punya tiap tahun?' },
    ],
  },

  /**
   * "Suit!": batu-gunting-kertas, pertama menang 3 ronde. Yang kalah dapat satu hukuman manis.
   */
  rps: {
    title: 'Suit!',
    hint: 'Meja suit di pojok galeri "Awal Cerita".',
    winsNeeded: 3,
    dares: [
      'Kirim voice note bilang "aku sayang kamu" dengan suara paling imut.',
      'Traktir minuman favorit pasangan minggu ini.',
      'Kirim 3 hal yang kamu suka dari pasanganmu lewat chat. Sekarang.',
      'Ganti foto profil jadi foto berdua selama sehari.',
      'Nyanyiin satu lagu kesukaan pasangan (boleh lewat telepon).',
      'Pijitin pasangan 10 menit pas ketemu nanti.',
      'Tulis surat cinta 3 kalimat di catatan HP, kirim fotonya.',
      'Turutin satu permintaan kecil pasangan hari ini.',
      'Kirim foto jelek kamu yang paling memalukan.',
      'Panggil pasangan "sayangku" di setiap chat sampai besok.',
    ],
  },

  /**
   * "Tebak Emoji": adu cepat menebak kata/judul dari emoji. Jawaban boleh lebih dari satu;
   * huruf besar/kecil & tanda baca diabaikan. `cat` = petunjuk kategori.
   */
  emoji: {
    title: 'Tebak Emoji',
    hint: 'Papan emoji di pojok galeri "Sampai Hari Ini".',
    rounds: 10,
    puzzles: [
      { e: '🍜🐔', cat: 'Makanan', a: ['mie ayam', 'mi ayam'] },
      { e: '☕🥛', cat: 'Minuman', a: ['kopi susu'] },
      { e: '🌙🍯', cat: 'Kata', a: ['bulan madu', 'honeymoon'] },
      { e: '🎂🕯️🎉', cat: 'Acara', a: ['ulang tahun', 'ultah', 'birthday'] },
      { e: '🎬🍿', cat: 'Kegiatan', a: ['nonton', 'nonton film', 'bioskop'] },
      { e: '🐊😏', cat: 'Julukan', a: ['buaya darat', 'buaya'] },
      { e: '❄️👸', cat: 'Film', a: ['frozen', 'elsa'] },
      { e: '🚢🧊💔', cat: 'Film', a: ['titanic'] },
      { e: '🧙‍♂️⚡👓', cat: 'Film', a: ['harry potter'] },
      { e: '🕷️🧑', cat: 'Film', a: ['spiderman', 'spider man'] },
      { e: '🦁👑', cat: 'Film', a: ['lion king', 'the lion king', 'raja hutan'] },
      { e: '🦖🏝️', cat: 'Film', a: ['jurassic park', 'jurassic world'] },
      { e: '👀❤️', cat: 'Kata', a: ['jatuh cinta', 'cinta pandangan pertama', 'naksir'] },
      { e: '💔🎵', cat: 'Kata', a: ['lagu galau', 'patah hati', 'galau'] },
      { e: '🍵🧊', cat: 'Minuman', a: ['es teh', 'teh es', 'es teh manis'] },
      { e: '🐢🐇', cat: 'Dongeng', a: ['kura kura dan kelinci', 'kelinci dan kura kura'] },
      { e: '🌹❤️', cat: 'Benda', a: ['mawar merah', 'bunga mawar', 'mawar'] },
      { e: '👻🏠', cat: 'Tempat', a: ['rumah hantu'] },
      { e: '🍚🍳', cat: 'Makanan', a: ['nasi telur', 'nasi goreng', 'nasgor'] },
      { e: '💍❓', cat: 'Momen', a: ['lamaran', 'melamar', 'dilamar', 'tunangan'] },
      { e: '🌧️🌈', cat: 'Alam', a: ['pelangi'] },
      { e: '😴📺', cat: 'Kebiasaan', a: ['ketiduran', 'ketiduran nonton tv'] },
    ],
  },

  /**
   * "Tangkap Hati": mini arcade 30 detik — tangkap hati & hadiah, hindari hati patah.
   * Berdua: main bersamaan dengan urutan jatuh yang sama, skor siapa paling tinggi.
   */
  catch: {
    title: 'Tangkap Hati',
    hint: 'Mesin arcade di sisi kanan Ruang Tengah.',
    seconds: 30,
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
