# Motion Effect: laporan dan panduan build

## Changelog
- Baru: `www/keyframes.js` (posisi X/Y, skala, rotasi, opasitas; easing linear/easeIn/easeOut/easeInOut) untuk video, gambar, dan teks.
- Keyframe dipakai oleh preview dan ekspor, serta tetap benar saat klip di-split.
- Slider Posisi X/Y. Jika klip punya keyframe, mengubah slider akan mencatatnya di posisi playhead.

Cara pakai: pilih klip, geser playhead, tekan "Pasang keyframe", geser lagi, lalu ubah slider.

## Hasil pengujian
| Pengujian | Status |
|---|---|
| Logika keyframe, easing, split, hapus (`node test-keyframes.js`) | Berhasil |
| Sintaks `video-editor.js` | Berhasil |
| Lihat bagian Fase 1 untuk uji browser | |
| `cap sync` | Gagal: butuh Node 24 (web hanya disalin manual ke assets Android) |
| Build APK | Belum dilakukan |
| Firebase login/logout | Belum diuji |

## Belum dibuat dari spesifikasi
Multi-track penuh, graph editor/Bezier, efek GPU, transisi baru, masking, blend mode, shape, audio lanjutan, mesin render native, AI yang menerapkan edit.

## Keterbatasan
- Ekspor masih MediaRecorder: biasanya WebM, maksimal 60 FPS. 90/120 FPS tidak ditawarkan karena tidak bisa dijamin.
- Penyimpanan hasil ekspor ke galeri Android belum diverifikasi.

## Build di Windows 11
Pasang Node.js 24 LTS dan Android Studio, lalu di folder proyek:

    npm install
    npx cap sync android
    npx cap open android

Di Android Studio: Build > Build APK(s). `local.properties` akan dibuat otomatis.

## Fase 1: audit dan stabilisasi
Perbaikan:
- `app.html` mengisi elemen yang tidak ada (`savedMusic`, `audioList`, `moods`). Akibatnya skrip berhenti, dan membuka proyek terhenti sebelum media dimuat.
- Ekspor proyek tanpa audio/video menghasilkan file 0 byte (terlihat di Chromium).
- Tombol Export dan Text berada di luar layar HP (lebar 390 px).
- Skala klip hilang di data track portabel. Impor web ke web sebelumnya sudah utuh, jadi catatan lama soal keyframe hilang itu keliru.

| Uji di Chromium (`python3 test-editor.py`, perlu Playwright) | Status |
|---|---|
| Impor gambar, keyframe, preview bergerak, undo/redo, split, muat ulang | Berhasil |
| Ekspor WebM (file tidak kosong; isi, durasi, FPS tidak diperiksa) | Berhasil |
| Video, audio, teks, impor/ekspor file proyek, login | Belum diuji |
| Perangkat Android | Belum diuji |

Masalah struktur: `video-editor.js` masih satu file besar (sekitar 1.500 baris) dan perlu dipecah bertahap. File web juga terduplikasi di root dan `www/`; yang dipakai Capacitor adalah `www/`.

Berikutnya (Fase 2): multi-track (tambah, kunci, sembunyikan, bisukan track) dan geser klip antar-track.

## Fase 2: multi-track
Baru (`www/tracks.js`): tambah/hapus track kosong, sembunyikan, bisukan, kunci, dan geser klip antar-track sejenis. Track video yang lebih atas menimpa yang di bawahnya.

| Uji di Chromium | Status |
|---|---|
| Geser ke track baru, sembunyikan/tampilkan, kunci menolak split, tersimpan setelah muat ulang | Berhasil |
| Bisukan, hapus track, track teks/audio, sentuhan di HP | Belum diuji |

Keterbatasan: tambah/sembunyikan/kunci track belum masuk undo; track belum bisa diganti nama atau diurutkan; teks selalu di atas video; impor media masuk ke track pertama bawaan jenisnya.

## Fase 3: animasi lanjutan
Temuan audit yang diperbaiki:
- Split pada animasi ber-easing mengubah gerakannya (bug sejak Fase 1).
- Klik klip tanpa digeser menambah langkah undo (bug sejak Fase 2).

Baru: salin satu/semua keyframe dan tempel di playhead (juga ke klip/track lain), graph editor Bezier dengan 2 handle, preset bawaan (Halus, Membal, Antisipasi) dan preset buatan sendiri. Easing lama tetap terbaca.

Cara pakai: taruh playhead di sebuah keyframe (yang bukan terakhir), lalu tarik handle di grafik atau pilih preset.

| Uji (`node test-keyframes.js`, `python3 test-fase3.py`, butuh Playwright dan ffmpeg) | Status |
|---|---|
| Split mempertahankan kurva, salin/tempel | Berhasil |
| Tarik handle (mouse), simpan preset, preview mengikuti kurva, undo tempel, muat ulang | Berhasil |
| Posisi X pada WebM hasil ekspor vs preview di detik 1, 2, 3 | Berhasil |
| Sentuhan di HP, ekspor skala/rotasi/opasitas, Android | Belum diuji |

Keterbatasan: grafik mengatur easing antar dua keyframe (satu kurva untuk semua properti), belum ada graph nilai/kecepatan per properti atau motion path. Preset tersimpan di perangkat, tidak ikut file proyek (kurva yang sudah dipakai tetap ikut). Papan salin hilang saat aplikasi ditutup.

## Sistem pembaruan OTA
Update Center di Settings; service worker dimatikan di aplikasi native agar tidak menahan file lama. Detail di UPDATE-SYSTEM.md.
