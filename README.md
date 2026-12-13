# Ruang Kita — Museum Virtual 3D untuk Berdua

Museum virtual 3D berisi foto-foto sebuah pasangan. Pengunjung masuk lewat tiket, memilih masuk sebagai salah satu dari dua orang (karakter cowok atau cewek), lalu berjalan menjelajahi ruangan dari sudut pandang orang ketiga. Berjalan **sepenuhnya lokal** — tanpa backend, database, API berbayar, atau CDN. Semua aset (model, tekstur, foto, font, decoder) ada di dalam folder proyek.

**Teknologi:** React 19 · Vite 8 · Three.js · React Three Fiber · @react-three/drei · CSS biasa.

---

## 1. Instalasi & Menjalankan

Prasyarat: **Node.js 20.19+ atau 22+** (cek dengan `node -v`). Unduh dari https://nodejs.org (versi LTS).

```bash
cd virtual-museum
npm install        # sekali saja, butuh internet untuk mengunduh paket
npm run dev        # buka http://localhost:5173
```

Setelah `npm install`, proyek tidak butuh internet lagi.

| Perintah | Fungsi |
|---|---|
| `npm run dev` | Server pengembangan dengan hot reload |
| `npm run build` | Build produksi ke folder `dist/` |
| `npm run preview` | Menjalankan hasil build (`dist/`) secara lokal di http://localhost:4173 (tanpa mode berdua online) |
| `npm start` | Server produksi: hasil build + ruang berdua online di http://localhost:4173 (port lain: `PORT=8080 npm start`). Jalankan `npm run build` dulu |

> Gunakan Chrome atau Edge terbaru untuk hasil terbaik. Jika laptop memakai mode hemat daya, pastikan browser boleh memakai GPU (Pengaturan Windows → Display → Graphics).

---

## 1b. Berdua Online (jalan bareng & ngobrol)

1. Buka museum, pilih **Kamu siapa?** di tiket. Tiap browser otomatis dapat **ruang pribadi** (kode acak di alamat, `?ruang=…`).
2. Di tiket, tekan **Undang** (salin tautan / lembar bagikan di HP) atau **WhatsApp**. Pasangan yang membuka tautan itu otomatis masuk sebagai orang satunya.
3. Tiket menunjukkan status pasangan: *belum datang*, *di depan pintu*, atau *sudah di dalam, nungguin kamu*.
4. Di dalam: kalian saling terlihat (jalan, duduk, dansa). **Ngobrol** lewat tombol 💬 kanan atas atau tekan **Enter**; pesan juga muncul sebagai balon di atas kepala, lengkap dengan tanda *sedang mengetik*. Ada balasan cepat ("Aku di …, sini deh").

Ngobrol bisa dari tiket (tombol **Ngobrol**) maupun di dalam museum, dan **pesan tetap sampai walau pasangan belum datang**: server mengingat 80 pesan terakhir per ruang **di memori saja** (bukan di disk). Riwayat hilang kalau server dimulai ulang atau ruang sepi 3 hari. Satu ruang maksimal **2 orang**.

**Deploy cepat (Render):** repo ini sudah berisi `render.yaml`. Masuk ke render.com → *New* → *Blueprint* → pilih repo ini → *Apply*. Beberapa menit kemudian museum online di `https://ruang-kita.onrender.com` (atau nama lain yang tersedia), lengkap dengan mode berdua & ngobrol. Paket gratis tidur setelah ±15 menit tanpa pengunjung; kunjungan pertama setelahnya butuh ±30 detik untuk bangun.

**Hosting:** butuh server Node yang mendukung WebSocket (mis. Railway, Render, Fly.io, VPS). Build: `npm install && npm run build`, start: `npm start`. Jalankan satu instance saja (daftar ruang ada di memori). Di hosting statis biasa (Netlify/Vercel/GitHub Pages) museum tetap jalan, hanya tanpa mode online: tiket menawarkan "Jalan ditemani" versi pendamping otomatis.

Teman di Wi-Fi yang sama bisa mencoba saat `npm run dev`: buka alamat *Network* yang dicetak di terminal.

> **Privasi:** kode ruang bukan kata sandi. Siapa pun yang tahu alamat situs bisa melihat semua foto di `public/photos`.

## 2. Mengatur Nama, Tanggal & Tema

Semua identitas pameran ada di **`src/data/exhibition.js`**:

| Field | Tampil di |
|---|---|
| `title` | Tiket, dinding pintu masuk, judul tab browser |
| `people[].name` | Pilihan "Masuk sebagai" di tiket, layar loading, dinding pintu masuk |
| `people[].character` | `'male'` atau `'female'` — model 3D untuk orang tersebut |
| `since` | "Berdua sejak" di tiket & tahun di dinding (format `YYYY-MM-DD`) |
| `subtitle` | Kalimat miring di bawah judul tiket |
| `rooms` | Nama ruangan di pojok kiri atas saat menjelajah |
| `about` | Panel teks di dinding aula |
| `music` | Musik latar dari YouTube (`youtubeId`, `title`, `artist`, `volume`, `start`). Hapus field ini untuk mematikan musik |

Nomor tiket bertambah setiap kali tiket disobek (disimpan di browser).

**Musik latar** mulai diputar saat tiket disobek dan berulang terus. Lagu diputar lewat YouTube IFrame Player resmi (tidak diunduh), jadi **satu-satunya fitur yang butuh internet** — kalau offline, museum tetap jalan tanpa musik. Untuk ganti lagu, salin ID dari link YouTube (`watch?v=XXXXXXXXXXX`) ke `music.youtubeId`; pastikan video mengizinkan embed (beberapa video resmi label musik memblokirnya). Musik bisa dimatikan lewat ⚙ Pengaturan → *Musik latar*, dan ikut mati saat tombol suara dimatikan.

---

## 3. Kontrol

| Tombol | Aksi |
|---|---|
| **W A S D** / panah | Berjalan (relatif terhadap arah kamera) |
| **Shift** | Berlari |
| **Mouse** | Mengatur arah pandang (klik layar dulu untuk mengunci kursor) |
| **Scroll** | Mendekat/menjauhkan kamera |
| **E** | Melihat foto saat berdiri di dekatnya (tekan lagi untuk menutup) |
| **E** (dekat bangku) | Duduk di bangku — gerak (W A S D) atau E lagi untuk berdiri. Saat duduk, E membuka foto terdekat |
| **E** (dekat amplop / kios / papan / peti) | Ambil amplop, mainkan kuis / puzzle, buka peti |
| **E** (dekat gramofon / pohon harapan / meja kenangan) | Putar/jeda musik, baca satu harapan, buka foto acak |
| **G** | Dansa (tekan lagi atau bergerak untuk berhenti; di mode berdua pasangan ikut berdansa) |
| **P** | Photo booth |
| **Esc** | Melepas kursor / menutup modal / menutup pengaturan |
| **H** | Menampilkan/menyembunyikan panduan kontrol |

Lompat (Space) sengaja tidak dibuat karena tidak dibutuhkan di museum dengan lantai rata.

**Di HP / tablet** (layar sentuh terdeteksi otomatis):

| Gestur | Aksi |
|---|---|
| **Joystick** kiri bawah | Berjalan — dorong sampai tepi untuk berlari |
| **Geser satu jari** di layar | Mengatur arah pandang |
| **Cubit (pinch)** dua jari | Mendekat/menjauhkan kamera |
| **Ketuk tombol "Lihat foto"** | Membuka foto terdekat |
| **Tombol 💃 / 📷** kanan bawah | Dansa / photo booth |

Di HP kualitas grafis default-nya **Rendah** (bisa dinaikkan di Pengaturan).

---

## 3b. Fitur Pengalaman

- **Intro sinematik** — setelah memuat, layar "Ketuk untuk masuk" (sekaligus menyalakan musik), lalu kamera terbang menyusuri museum ±12 detik dengan judul, nama, dan "hari ke-N" bersama. Bisa dilewati (tombol *Lewati* / Esc). Jalur kamera ada di `src/lib/introPath.js`.
- **Masuk sebagai Showi, Fasya, atau Berdua** — di mode *Berdua* kamu mengendalikan satu orang (pilih di tiket: "jalan sebagai …"), pasangannya ikut menemani: mengikuti jejak langkah (tidak tersangkut di pintu), berdiri di samping saat berhenti, ikut menghadap foto, duduk di sebelahmu, dan ikut berdansa.
- **Dansa** (tombol 💃 / G) — animasinya dibuat dari kerangka oleh `tools/retarget_animations.mjs` (tanpa file Mixamo tambahan); kaki memakai IK agar tetap menapak lantai.
- **Properti tambahan** — gramofon di pojok musik (piringan berputar, E = putar/jeda musik), papan neon nama berdua di atasnya, lampu tumbler di plafon kedua galeri (lebih terang saat senja/malam), tali pembatas beludru + balon hati di sekeliling peti, pohon harapan (galeri barat), dan meja kenangan dengan polaroid (galeri timur). Isi harapan, foto di meja, dan tulisan neon diatur di **`src/data/extras.js`**; posisinya di `extraProps` (`museumLayout.js`).
- **Photo booth** (📷 / P) — kamera pindah ke depan karakter, pilih pose, jepret dengan hitung mundur, hasilnya kartu bergaya polaroid yang bisa disimpan / dibagikan.
- **Tantangan & peti harta karun** — 5 amplop tersembunyi (tiap amplop menyimpan satu huruf kata rahasia), kuis, puzzle foto, dan *Garis Waktu* (urutkan foto kenangan; meja di depan foto besar aula). Setiap tantangan yang selesai menyalakan satu permata di tiang peti. Setelah semuanya selesai, peti minta kata rahasia (susun huruf dari amplop). Begitu benar: tutup terbuka, montase foto, hitungan hari bersama (dari `exhibition.since`), lalu surat yang ditutup dengan kata rahasia, plus opsi menulis surat balasan (diunduh sebagai kartu). **Semua isinya diatur di `src/data/challenges.js`** — huruf & isi amplop, kata rahasia, soal kuis, foto puzzle, urutan garis waktu, montase, teks surat. Progres tersimpan di browser; ulangi lewat ⚙ Pengaturan → *Ulangi dari awal*.
- **Suasana Siang / Senja / Malam** — tombol matahari/bulan di kanan atas atau ⚙ Pengaturan. Senja: cahaya jingga + debu keemasan; malam: skylight gelap + kunang-kunang (`src/lib/ambience.js`).
- **Video & voice note per foto** — tambahkan `video` dan/atau `voice` di `src/data/photos.js` (file di `public/videos/` dan `public/voice/`). Video diputar tanpa suara di bingkai saat didekati (hanya satu video terdekat sekaligus, hemat untuk HP) dan dengan suara di modal; musik otomatis dipelankan.
- **Musik per ruangan** — isi `music.rooms` (dan opsional `music.chest`) di `src/data/exhibition.js`; lagu berganti dengan pudar saat pindah ruangan / saat peti dibuka.
- **Permainan tambahan** (isi di `src/data/challenges.js`, properti 3D di `src/museum/PlayProps.jsx`):
  - *Siapa yang Paling…?* — podium dua tombol di sisi kiri aula; pilih salah satu nama diam-diam, dibuka bersamaan (berdua).
  - *Memori Foto* — meja kartu di galeri barat; 16 kartu berisi foto kalian. Berdua: bergiliran, dapat pasangan boleh lanjut, skor masing-masing. Sendiri juga bisa (rekor langkah tersimpan).
  - *Kartu Cerita* — sudut lesehan di galeri timur; kartu pertanyaan Manis / Lucu / Dalam / Masa depan, diambil bergantian (atau sendiri).
  - *Tangkap Hati* — mesin arcade di sisi kanan aula; 30 detik menangkap 💗/💛/🎁 dan menghindari 💔. Berdua: hujan hatinya sama persis, skor diadu. Sendiri: rekor tersimpan.
  - *Suit!* — meja di Taman Bintang; batu-gunting-kertas dibuka bersamaan, pertama menang 3. Yang kalah dapat hukuman manis (daftar `rps.dares`).
  - *Tebak Emoji* — papan di Taman Bintang; adu cepat menebak 10 teka-teki emoji (daftar `emoji.puzzles`, jawaban boleh lebih dari satu).
- **Taman Bintang** (`src/museum/Garden.jsx`, denah `GARDEN`/`gardenProps` di `museumLayout.js`): taman terbuka di balik dinding utara, lewat dua pintu di galeri barat & timur. Langit malam berbintang dan bulan, air mancur (lempar koin → ramalan dari `extras.fortunes`), ayunan berdua, bangku, pohon berlampu, lampu taman, bunga, dan kunang-kunang. Nama ruangannya di `exhibition.rooms.garden`.
- **Lampion harapan** (tombol lampion di kanan bawah) — tulis satu harapan, lampion menyala naik dari depan karakter dan melayang di dekat plafon. Berdiri menghadap lampion → harapannya muncul. Lampion pasangan muncul langsung (dengan notifikasi) dan semuanya tersimpan per kode ruang (`src/lib/lanterns.js`, 3D: `src/museum/Lanterns.jsx`).
- **Aula berubah setelah peti dibuka** — untaian lampu tumbler berkelip melintang di bawah plafon aula dan kelopak bunga turun pelan, di layar kalian berdua (`src/museum/Celebration.jsx`).
- **Tur sinematik / mode rekam** (tombol kamera video di kanan bawah) — hitung mundur 3 detik (mulai rekam layar), lalu kamera terbang ±30 detik mengelilingi aula, kedua galeri, dan semua properti, dengan bilah sinema, teks nama & "hari ke-N", dan kartu penutup. Pas untuk konten TikTok/Reels. Jalur kamera di `src/lib/tourPath.js`; Esc / *Selesai* untuk berhenti.
- **Pratinjau link** — judul & deskripsi saat link dibagikan (WhatsApp, IG, X) diambil dari `exhibition.js`; gambarnya `public/og.jpg` (1200×630, ganti sesukamu). WhatsApp butuh alamat gambar lengkap: `npm start` mengisinya otomatis; untuk hosting statis, build dengan `SITE_URL=https://domainmu.com npm run build`.
- **Hemat baterai** — saat tab tidak dilihat (pindah tab / layar HP mati) render 3D dan musik berhenti, lalu lanjut saat kembali; di balik permainan berdua/garis waktu render hanya bila perlu. GPU yang dipakai adalah GPU hemat daya bawaan browser.

---

## 4. Struktur Proyek

```
virtual-museum/
├── public/                       ← aset statis (disajikan apa adanya)
│   ├── models/Showi.glb          ← karakter cowok (Ready Player Me, animasi Idle/Walk/Run tertanam)
│   ├── models/Cewek.glb          ← karakter cewek (Microsoft Rocketbox Female_Adult_11)
│   ├── textures/                 ← tekstur lantai & dinding (color/normal/roughness)
│   ├── photos/                   ← foto resolusi penuh (dimuat saat modal dibuka)
│   │   └── thumbs/               ← versi kecil untuk tekstur di dinding
│   └── draco/                    ← decoder Draco lokal (untuk GLB terkompresi)
├── src/
│   ├── data/
│   │   ├── exhibition.js         ← ★ NAMA PASANGAN, TANGGAL, JUDUL — edit di sini
│   │   ├── photos.js             ← ★ DATA FOTO — edit di sini (termasuk video / voice note)
│   │   ├── challenges.js         ← ★ TANTANGAN & UCAPAN PETI — edit di sini
│   │   ├── extras.js             ← ★ ISI POHON HARAPAN, MEJA KENANGAN, NEON — edit di sini
│   │   └── museumLayout.js       ← denah: dinding, lantai, bangku, lampu, titik mulai
│   ├── museum/                   ← rendering ruangan
│   │   ├── Experience.jsx        ← <Canvas>, urutan pemuatan bertahap
│   │   ├── MuseumRoom.jsx        ← lantai, dinding, plafon, skylight
│   │   ├── Lighting.jsx          ← environment map, lampu, kolam lampu sorot
│   │   ├── Furniture.jsx         ← bangku, alas patung, patung, tanaman
│   │   └── useMuseumMaterials.js ← material bersama
│   ├── components/
│   │   ├── character/            ← Character.jsx (model+animasi), Player.jsx (gerak, kamera, interaksi)
│   │   ├── gallery/              ← Gallery.jsx, PhotoFrame.jsx (bingkai, label, armatur lampu)
│   │   └── ui/                   ← LoadingScreen, TicketIntro (tiket masuk), HUD, PhotoModal, SettingsPanel
│   ├── hooks/useGameControls.js  ← tombol E/Esc/H, pointer lock
│   ├── lib/                      ← collision, input, audio, geometri, preset kualitas
│   ├── styles/global.css
│   ├── store.js                  ← state global ringan (tanpa library)
│   ├── App.jsx
│   └── main.jsx
├── tools/generate_assets.py      ← (opsional) pembuat tekstur & karya placeholder
├── tools/compress_textures.mjs ← kompres tekstur GLB ke JPEG (macOS)
├── tools/rocketbox/             ← (opsional) pipeline impor avatar Rocketbox
├── tools/animations/Soldier.glb ← sumber animasi Mixamo untuk retarget (tidak dimuat website)
├── tools/retarget_animations.mjs ← (opsional) retarget antar-karakter Mixamo
└── package.json
```

---

## 5. Menambahkan / Mengganti Foto

1. **Siapkan file.** Simpan foto ke `public/photos/` (mis. `pantai-bali.jpg`). Sisi terpanjang ±1600–2400 px, JPG kualitas 80–85 sudah cukup tajam.
2. **(Disarankan) buat thumbnail** sisi terpanjang ±640 px (±40 KB, kualitas JPG ±72) dengan nama yang sama di `public/photos/thumbs/`. Thumbnail inilah yang ditempel di dinding 3D, sehingga memori GPU tetap kecil. Foto besar hanya diunduh saat modal dibuka.
3. **Tambahkan entri** di `src/data/photos.js`:

```js
{
  id: 'pantai-bali',                         // unik
  title: 'Pantai Bali',
  description: 'Matahari terbenam di Pantai Kuta…',
  src: '/photos/pantai-bali.jpg',
  thumb: '/photos/thumbs/pantai-bali.jpg',   // opsional
  position: [-17.85, 1.7, 3],                // titik tengah foto di permukaan dinding
  rotationY: FACING.EAST,                    // arah hadap foto
  size: [1.6, 1.07],                         // [lebar, tinggi] meter — samakan rasio dengan foto
  frame: 'dark',                             // 'dark' | 'oak' | 'white'
  info: { Tanggal: 'Agustus 2025', Tempat: 'Bali' },
},
```

**Menentukan posisi:** komentar di atas `photos.js` mencantumkan koordinat permukaan setiap dinding. Contoh: dinding barat ada di `x = -17.85` dan fotonya harus menghadap timur (`FACING.EAST`); posisi sepanjang dinding diatur lewat `z` (rentang -11 sampai 11). Tinggi pusat foto standar `1.7`. Beri jarak antar-foto minimal ±1 m lebih dari lebarnya.

**Menghitung `size`:** jika foto 3000×2000 px (rasio 1.5) dan lebar yang diinginkan 1.6 m, maka tinggi = 1.6 / 1.5 = 1.07 → `size: [1.6, 1.07]`.

Dua nilai pertama di `info` (mis. tanggal & tempat) tampil di label dinding dan di atas judul modal; field tambahan muncul sebagai tabel di modal. Lampu sorot, armatur plafon, label dinding, dan deteksi tombol E otomatis mengikuti data ini. Semua judul & cerita foto yang ada sekarang hanyalah contoh. Jumlah foto yang direkomendasikan: di bawah 50.

Membuat thumbnail cepat (butuh Python + Pillow). Thumbnail yang ringan membuat foto di dinding cepat muncul; foto resolusi penuh diunduh diam-diam di latar belakang setelah museum siap:
```bash
python -c "from PIL import Image;import glob,os;[ (lambda im:(im.thumbnail((640,640)),im.convert('RGB').save('public/photos/thumbs/'+os.path.basename(p),quality=72,optimize=True)))(Image.open(p)) for p in glob.glob('public/photos/*.jpg')]"
```

---

## 6. Karakter & Mengganti Karakter

- **Showi** — *Casual Man -RIGGED-* (Ready Player Me) oleh NABEEL619. Rig-nya sudah ada tapi tanpa animasi.
- **Fasya** — *Ready Player Me female character* oleh readyplayerme. Rig-nya sudah ada tapi tanpa animasi; tekstur besar dikompres ulang ke JPEG.

Animasi Idle/Walk/Run keduanya diambil dari karakter Mixamo (`tools/animations/Soldier.glb`) lalu di-*retarget* oleh `tools/retarget_animations.mjs`:

- nama tulang hasil ekspor Sketchfab (`Hips_66`) dikembalikan ke nama aslinya;
- pose rest target (pose-A) diselaraskan ke pose-T sumber per tulang, lalu rotasi dipindahkan di ruang dunia;
- Idle "kuda-kuda" bawaan Soldier ditenangkan jadi posisi berdiri santai;
- klip **Sit** (duduk) dan **Dance** dibuat langsung dari arah tulang (`addPoseClip`): pinggul duduk setinggi dudukan bangku (`SEAT_HIP`), kaki dansa memakai IK agar telapak tetap menapak lantai.

Hasilnya sudah tersimpan di `public/models/`, jadi pipeline ini **tidak perlu dijalankan** kecuali ingin ganti avatar.

Kedua model dimuat di awal (±4.6 MB total) supaya ganti karakter di tiket langsung terlihat. Karakter juga bisa diganti saat menjelajah lewat ⚙ Pengaturan.

### Mengganti dengan avatar ber-rig lain (Ready Player Me / Mixamo)

```bash
node tools/retarget_animations.mjs tools/animations/Soldier.glb sumber/Karakter.glb tmp/karakter-anim.glb
node tools/compress_textures.mjs tmp/karakter-anim.glb public/models/Showi.glb   # tekstur besar → JPEG
```

### Mengganti dengan avatar Rocketbox lain

Daftar avatar beserta gambar pratinjaunya ada di https://github.com/microsoft/Microsoft-Rocketbox/tree/master/Assets/Avatars (folder `Adults`, tiap folder punya file `.png` pratinjau). Butuh Python 3 (`pip install numpy pillow`).

```bash
# 1. Ambil folder avatar, mis. Female_Adult_11 (berisi Export/*.fbx dan Textures/*.tga)
# 2. FBX → GLB (biner FBX2glTF hanya x86: di Mac M1/M2/M3 pasang Rosetta dulu → softwareupdate --install-rosetta)
node tools/rocketbox/fbx_to_glb.mjs Female_Adult_11/Export/Female_Adult_11.fbx tmp/Female_Adult_11.glb
# 3. Tekstur → ukuran web
python tools/rocketbox/convert_textures.py Female_Adult_11/Textures tmp/tex-f11
# 4. Sumber animasi Soldier + pose buatan Sit & Dance (sekali saja)
KEEP_TPOSE=1 node tools/retarget_animations.mjs tools/animations/Soldier.glb tools/animations/Soldier.glb tmp/soldier-plus.glb
# 5. Pasang tekstur + retarget Idle/Walk/Run/Sit/Dance
node tools/rocketbox/import_rocketbox.mjs tmp/Female_Adult_11.glb tmp/tex-f11 tmp/soldier-plus.glb public/models/Cewek.glb
```

Untuk karakter cowok, ganti nama output menjadi `Showi.glb`, atau ubah `url` di objek `characters` dalam `src/data/exhibition.js`.

Model GLB lain yang sudah punya animasi bernama **`Idle`**, **`Walk`**, dan **`Run`** serta menghadap -Z juga bisa langsung dipakai tanpa langkah di atas.

---

## 7. Optimasi & Performa

Target perangkat: laptop RAM 8 GB, Intel Core i3 Gen 11 (Iris Xe / UHD).

- **Preset kualitas** (menu awal atau ⚙ Pengaturan):
  - *Rendah* — resolusi render 0.75–1×, tanpa lampu sorot real-time, bayangan blob.
  - *Sedang* (default) — 2 lampu sorot real-time di foto terdekat, bayangan blob.
  - *Tinggi* — 4 lampu sorot, bayangan karakter real-time, resolusi hingga 2×.
  - Aktifkan **Tampilkan FPS** di Pengaturan untuk memantau; turunkan preset bila di bawah ±40 FPS.
- **Anggaran lampu tetap:** 1 hemisphere + 3 point light + 1 directional + 0–4 spotlight. Spotlight dipinjamkan otomatis ke foto terdekat, sementara foto lain diterangi "sapuan cahaya" palsu (tekstur) yang hampir tanpa biaya.
- **Hanya satu sumber bayangan real-time** (karakter, kualitas Tinggi). Furnitur memakai bayangan kontak statis.
- **Geometri digabung**: semua dinding = 1 mesh, skirting = 1 mesh, armatur lampu = instanced mesh.
- **Material & tekstur dipakai ulang**; UV berskala dunia sehingga satu tekstur 1K melapisi semua dinding tanpa melar.
- **Pemuatan bertahap**: loading screen hanya menunggu arsitektur + karakter (±6.5 MB termasuk kedua karakter). Thumbnail foto dimuat per bingkai setelahnya; foto resolusi penuh baru diunduh saat modal dibuka.
- **Render on demand** saat modal terbuka (GPU beristirahat).
- **Tanpa render ulang React per frame**: gerak, kamera, dan deteksi jarak berjalan di `useFrame`; React hanya diperbarui saat nilai yang ditampilkan HUD berubah.
- **Collision tanpa physics engine**: lingkaran vs kotak (AABB) dari data denah — murah dan stabil.

Total aset saat ini ±12.5 MB (dua model 5 MB, tekstur 1.2 MB, foto+thumbnail ±5.6 MB, decoder 0.8 MB) — jauh di bawah target 50–150 MB.

**Mengompresi model GLB sendiri** (mis. model karakter/furnitur baru dari Blender):
```bash
npx @gltf-transform/cli optimize input.glb public/models/output.glb --texture-compress webp --texture-size 1024
```
Decoder Draco dan Meshopt sudah tersedia lokal, jadi model terkompresi tetap bisa dimuat tanpa internet.

---

## 8. Mengubah Denah Museum

Seluruh arsitektur dibaca dari `src/data/museumLayout.js`. Setiap dinding adalah kotak `{ x, z, w, d }` (pusat + ukuran dalam meter). Kotak yang sama dipakai untuk **render dan collision**, jadi keduanya selalu sinkron. Bangku, alas patung, dan pot tanaman juga otomatis menjadi penghalang.

---

## 9. Sumber Aset & Lisensi

| Aset | Sumber | Lisensi / catatan |
|---|---|---|
| `models/Showi.glb` | **"Casual Man -RIGGED-"** oleh NABEEL619 (https://skfb.ly/oXXO6), dibuat dengan Ready Player Me; animasi diretarget dari Soldier.glb oleh `tools/retarget_animations.mjs`. | **CC Attribution 4.0** — nama pembuat wajib dicantumkan. |
| `models/Cewek.glb` | Avatar **Female_Adult_11** dari **Microsoft Rocketbox** (https://github.com/microsoft/Microsoft-Rocketbox); animasi diretarget dari Soldier.glb, pose Sit & Dance buatan sendiri. | **MIT** — boleh untuk komersial, sertakan `models/LICENSE-Rocketbox.md`. |
| `tools/animations/Soldier.glb` (sumber animasi) | Contoh resmi Three.js; karakter & animasi dari **Mixamo** (Adobe). Hanya dipakai saat build, tidak dimuat website. | Animasi Mixamo bebas royalti untuk proyek pribadi/komersial, tetapi file aslinya tidak boleh dibagikan ulang sebagai aset mentah. |
| Tekstur (`textures/`) | Dibuat secara prosedural oleh `tools/generate_assets.py` | Buatan sendiri — bebas dipakai |
| Karya placeholder (`photos/`) | Dibuat secara prosedural oleh `tools/generate_assets.py` | Buatan sendiri — bebas dipakai, tinggal diganti |
| Font Cormorant Garamond, Inter & DM Mono | Paket npm `@fontsource/*` (dibundel lokal) | SIL Open Font License 1.1 |
| Decoder Draco (`draco/`) | Disalin dari `three/examples/jsm/libs/draco` | Apache 2.0 |
| Suara (ambience & klik UI) | Disintesis langsung dengan Web Audio API | Tanpa file, tanpa lisensi |
| Musik latar | Diputar dari YouTube via IFrame Player API (default: Stephen Sanchez — *Until I Found You*, video resmi) | Tidak disalin ke proyek; hak cipta tetap milik pemilik lagu |

Membuat ulang tekstur/karya placeholder (opsional, butuh Python 3 + `pip install numpy pillow`):
```bash
python tools/generate_assets.py            # semuanya
python tools/generate_assets.py wood arts  # sebagian
```

---

## 10. Pemecahan Masalah

- **Layar hitam / "WebGL tidak didukung"** — perbarui driver grafis Intel dan pastikan *Hardware acceleration* aktif di pengaturan browser.
- **Mouse tidak menggerakkan kamera** — klik sekali di area 3D untuk mengunci kursor. Setelah menekan Esc, browser memberi jeda ±1 detik sebelum kursor bisa dikunci lagi.
- **FPS rendah** — pilih preset *Rendah*, tutup tab browser lain, dan sambungkan charger (mode baterai menurunkan performa GPU).
- **Foto baru tidak muncul** — periksa path di `photos.js` (diawali `/photos/…`, huruf besar/kecil harus sama persis) dan lihat Console browser (F12).
- **Port 5173 terpakai** — Vite otomatis memakai port berikutnya; lihat alamat yang tercetak di terminal.
- **Debug (mode dev)** — di Console browser: `__museum.get()` untuk melihat state, `__player.set(x, z, yaw)` untuk memindahkan karakter.
