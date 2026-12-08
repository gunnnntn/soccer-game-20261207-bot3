# Derby Nusantara — Garuda FC vs Komodo FC

[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/gunnnntn/soccer-game-20261207-bot3/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/gunnnntn/soccer-game-20261207-bot3/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

Game sepak bola 2D orisinal untuk bounty make.fun
[best-soccer-game-20261207-1600](https://make.fun/c/best-soccer-game-20261207-1600):
**Garuda FC** (merah) melawan **Komodo FC** (biru) dalam derby 5 lawan 5
selama 2 menit di Liga Nusantara. Tanpa library, tanpa network — murni
Canvas + WebAudio, semua file di bawah `game/`.

## Cara main

- **WASD / panah** — gerakkan pemain terdekat bola (ganti otomatis)
- **Shift** — sprint, menguras stamina (lihat bar stamina kanan atas)
- **Klik mouse** — umpan ke arah kursor; di sepertiga akhir, klik ke arah
  gawang = tembakan
- **Spasi (tahan lalu lepas)** — tembak ke gawang dengan tenaga terisi
  (makin lama ditahan, makin keras dan makin melambung)
- **R** — main lagi setelah full time; **M** — bisu

## Yang ada di dalam game

- Passing terarah + umpan terobosan, pressing lawan, kiper yang menukik
  saat tembakan datang, dan stamina sprint yang bisa habis.
- Bola melambung (bayangan mengecil saat bola naik), jejak bola saat cepat,
  dan tembakan yang naik ke atas gawang.
- Stadion keliling lapangan: tribun penuh penonton yang melonjak saat gol,
  confetti, goyangan layar, sorakan penonton + klakson gol (WebAudio).
- Pertandingan yang berakhir: layar Full Time dengan skor, pemenang, dan
  daftar gol.

## Menjalankan

```sh
node serve.ts   # lalu buka http://localhost:8080
```

Screenshot deterministik: `?shot=cover|goal|kickoff|fulltime` (lihat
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
- `game/src/poses.js` — pose screenshot deterministik
- `game/src/game.js` — mesin pertandingan + loop
- `main.ts` — program penyerahan (menulis `/output/dossier.json`)
- `vendor/makefun-game.ts` — library dossier dari kit (tidak diubah)

Lisensi: MIT.
