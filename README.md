# Kala — React Native Android (Tahap 1: Lokal / Offline Standalone)

Implementasi aplikasi Android **Kala** menggunakan React Native (Expo SDK 58 + TypeScript strict) berdasarkan prototipe Liquid Glass dan dokumentasi arsitektur di `../docs/`.

## Fitur yang Tersedia (Tahap 1 — 100% Lokal)
- **Multi-Space & Anti Salah Kirim**: 3 *Space* starter (*Couple* & *Circle*), buat *Space* baru, 4 preset tema (`Terracotta`, `Pine`, `Cobalt`, `Ochre`) dengan *ambient radial wash*.
- **Floating Liquid Glass Tab Bar**: Kapsul melayang 4 tab (`Kalender`, `Arsip`, `Tanggal`, `Ruang`), *sliding lens*, *scroll-to-minimize*, dan tombol kamera orb terpisah.
- **Kalender Visual & Streak**: Grid `3:4`, 3 gaya bingkai (`Minimal`, `Polaroid`, `Film`), *Tanggal Memorable* + stiker emoji, badge `+N`, *Prompt Harian Circle*, *On This Day*, dan partikel *Confetti*.
- **Composer Daily PAP Lokal**: Kamera/galeri (`expo-image-picker`), kompresi `WebP Hemat` / `HD Original`, penyimpanan file fisik di `expo-file-system` + metadata `expo-sqlite`, geotag GPS atau *Tanpa lokasi* (EXIF stripping).
- **Photo Stack Viewer**: Kartu bertumpuk, gestur swipe dengan rotasi, reaksi emoji, catatan singkat, dan tombol *Lihat di Peta*.
- **Arsip Galeri & Peta Foto**: Grid 3 kolom `FlashList` + Peta Foto interaktif dengan pin thumbnail foto dan floating card `< 1/N >`.
- **Tanggal Penting & Pengingat Lokal**: Countdown `H-N` + *Local Scheduled Notification* H-1.
- **Rekap Bulanan & Pratinjau Widget**: *Simpan Poster* PNG ke Galeri, *Ekspor PDF* kalender bulanan, dan pratinjau widget `2×2` & `4×2` (serta `widget-snapshot.json` lokal).

## Menjalankan di Android

```bash
cd /home/larona/Desktop/Proyek/memo/kala-app

# Pastikan ANDROID_HOME mengarah ke Android SDK lokal (opsional untuk emulator/native build)
export ANDROID_HOME="$HOME/Android/Sdk"
export PATH="$PATH:$ANDROID_HOME/platform-tools"

# Jalankan Metro bundler & buka di Expo Go / Emulator Android
npm run android

# Pemeriksaan TypeScript & Unit Test
npm run typecheck
npm test
```
