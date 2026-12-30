# Sistem pembaruan OTA
Plugin `@capawesome/capacitor-live-update` 9.2.0, server Firebase Hosting (`hosting/updates/`). Kode: `www/update.js`, `scripts/release.js`.

## Sekali saja (PC Windows, Node 24)
    npm install
    node scripts/release.js keygen
    npx cap sync android
Lalu build dan pasang APK baru. APK lama tidak bisa menerima OTA. Simpan `..\motioneffect-keys\private.pem`; jangan dibagikan.

## Setiap rilis
    node scripts/release.js 1.0.1 "Perbaikan timeline" 1
    firebase deploy --only hosting --project motion-effect-546f7
Deploy hanya mengisi situs `motion-effect-app` (diatur di `firebase.json`).

Jika menambah plugin atau mengubah kode native: naikkan `versionCode`, build APK, dan isi minimumNativeVersion dengan angka itu.

## Perilaku
- Cek otomatis saat dibuka; notifikasi ditunda selama editor terbuka. Update wajib (`--mandatory`) hanya menghilangkan tombol "Nanti".
- Gagal boot dalam 10 detik: plugin kembali ke bundle bawaan APK. Tombol "Kembali ke versi sebelumnya" memakai bundle sebelumnya.
- Unduhan yang putus diulang dari awal (tidak dilanjutkan).

## Status uji
| Uji | Status |
|---|---|
| Tidak ada/ada update, unduh gagal, checksum gagal, offline, URL asing, butuh APK, rollback, data proyek (`node test-update.js`, plugin tiruan) | Berhasil |
| Tanda tangan skrip rilis (asli diterima, dirusak ditolak, diverifikasi di Node) | Berhasil |
| Notifikasi, unduh, pasang di browser (`python3 test-update-ui.py`, plugin tiruan) | Berhasil |
| Plugin asli di Android, verifikasi bundle native, rollback nyata, deploy Firebase, build APK | **Belum diuji** |
