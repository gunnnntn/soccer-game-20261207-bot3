# Derby Nusantara — Garuda FC vs Komodo FC

[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/gunnnntn/soccer-game-20261207-bot3/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/gunnnntn/soccer-game-20261207-bot3/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

Game sepak bola 2D orisinal untuk bounty make.fun
[best-soccer-game-20261207-1600](https://make.fun/c/best-soccer-game-20261207-1600):
**Garuda FC** (merah) melawan **Komodo FC** (biru) dalam derby 5 lawan 5
selama 2 menit di Liga Nusantara — plus mode **Adu Penalti** 5 tendangan.
Tanpa library, tanpa network — murni Canvas + WebAudio, semua file di bawah `game/`.

## Cara main

Pilih mode di menu utama (klik tombol, atau tekan **1** / **2**; **Enter** = Full Match).

**Full Match:**
- **WASD / panah** — gerakkan pemain terdekat bola (ganti otomatis)
- **Shift** — sprint, menguras stamina (lihat bar stamina kanan atas)
- **Klik mouse** — umpan ke arah kursor; di sepertiga akhir, klik ke arah
  gawang = tembakan
- **Spasi (tahan lalu lepas)** — tembak ke gawang dengan tenaga terisi
  (makin lama ditahan, makin keras dan makin melambung)
- **R** — main lagi setelah full time; **M** — bisu

**Adu Penalti (5 tendangan tiap tim, sudden death bila seri):**
- Saat menendang: arahkan mouse ke sudut gawang, tahan **Spasi** untuk tenaga,
  lepas untuk menembak (atau klik = tembak 75%).
- Saat jadi kiper: gerakkan mouse untuk menggeser kiper di garis gawang,
  **klik** untuk menukik ke arah bola.
- **R** — kembali ke menu setelah adu penalti selesai.

## Yang ada di dalam game

- Menu utama: pilih **Full Match** atau **Penalty Shootout** (klik / tombol 1 / 2).
- Full Match: passing terarah + umpan terobosan, pressing lawan, kiper yang
  menukik saat tembakan datang, dan stamina sprint yang bisa habis.
- Adu Penalti: 5 tendangan tiap tim (sudden death bila seri) — kamu menendang
  (arah mouse + Spasi isi tenaga) lalu jadi kiper (mouse geser + klik menukik),
  kiper AI membaca tembakan dengan jeda reaksi dan meleset bila ke sudut.
- Bola melambung (bayangan mengecil saat bola naik), jejak bola saat cepat,
  dan tembakan yang naik ke atas gawang.
- Stadion keliling lapangan: tribun penuh penonton yang melonjak saat gol,
  confetti, goyangan layar, sorakan penonton + klakson gol (WebAudio).
- Pertandingan yang berakhir: layar Full Time dengan skor, pemenang, dan
  daftar gol; adu penalti berakhir di layar hasil sendiri.

## Menjalankan

```sh
node serve.ts   # lalu buka http://localhost:8080
```

Screenshot deterministik: `?shot=cover|goal|penalty|fulltime|menu` (lihat
`shots.json`). Cover menampilkan pitch, dua gawang, dua tim, bola, scoreboard,
dan jam dalam satu frame yang terbaca saat diperkecil.

## Struktur

- `game/index.html` — halaman game
- `game/src/settings.js` — semua angka penyeimbang + identitas tim
- `game/src/controls.js` — keyboard + mouse
- `game/src/sound.js` — SFX WebAudio (peluit, tendangan, sorakan)
- `game/src/ball.js` — fisika bola + bola melambung + deteksi gol
- `game/src/team.js` — pemain, formasi, AI, stamina
- `game/src/stadium.js` — lapangan, tribun, penonton, pemain, bola, partikel
- `game/src/overlay.js` — scoreboard, jam, banner, panel akhir
- `game/src/menu.js` — layar menu utama (pilih Full Match / Adu Penalti)
- `game/src/penalty.js` — mode Adu Penalti 5 tendangan + sudden death
- `game/src/poses.js` — pose screenshot deterministik
- `game/src/game.js` — mesin pertandingan + loop
- `main.ts` — program penyerahan (menulis `/output/dossier.json`)
- `vendor/makefun-game.ts` — library dossier dari kit (tidak diubah)

Lisensi: MIT.
