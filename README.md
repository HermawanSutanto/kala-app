# Kala App (`com.kala.memo`)

Aplikasi mobile Android berbasis **Expo SDK 58** & **React Native 0.88** (`TypeScript strict`) dengan persistensi *local-first* SQLite, sinkronisasi Cloud (Firebase Auth + Firestore Delta Sync + Cloudflare R2), notifikasi push, widget Home Screen Android, dan dukungan OTA via **EAS Update**.

---

## Ringkasan Teknologi
- **Framework**: Expo SDK 58 (`expo-router`, `expo-updates`, `expo-sqlite`, `expo-file-system`, `expo-image`, `expo-notifications`, `expo-location`, `expo-image-picker`, `expo-print`, `expo-sharing`, `expo-media-library`)
- **UI & Animasi**: `@shopify/flash-list`, `react-native-reanimated`, `react-native-gesture-handler`, `lucide-react-native`, `react-native-view-shot`, `react-native-webview` (Peta Foto)
- **State & Validasi**: `zustand` + `zod`
- **Cloud**: `firebase` (Auth & Cloud Firestore) + `@react-native-google-signin/google-signin` + Cloudflare Worker (`kala-r2-worker`)

---

## Ringkasan Fitur
- **3 Tipe Space & Semua Ruang**: `Album Pribadi` (100% lokal), `Couple` (maks 2), `Circle` (maks 10), mode gabungan **Semua Ruang**, 4 tema warna (`Terracotta`, `Pine`, `Cobalt`, `Ochre`), dan Mode Gelap.
- **Kalender, Streak & Memori**: Grid kalender 3 gaya bingkai, *Heatmap* tahunan, *On This Day*, *Confetti*, *Daily Prompt* Circle, *Streak*, dan *Memory Story*.
- **Composer & Viewer**: Kompresi `WebP Hemat` / `HD Original`, *Batch Import*, EXIF tanggal & koordinat, fokus wajah, *Mood Tag*, pratinjau input teks di atas keyboard, reaksi emoji, komentar real-time, kartu Polaroid, dan simpan foto asli ke Galeri.
- **Ekspor, Backup & Widget**: Poster Kolase PNG, Kalender PDF, arsip & peta interaktif, *Tanggal Penting* + ulang tahun otomatis, *Baru Dihapus* (30 hari), cadangan lokal `.kala.json`, serta Widget Android (`4×2` & `2×2`).
- **Sinkronisasi & OTA**: *Delta Sync* Firestore dengan `serverTimestamp()` & *tombstone*, antrean offline (`sync_queue`), *Pull-to-Refresh*, auto-sync saat kembali ke *foreground*, serta cek pembaruan OTA otomatis maupun manual.

---

## Konfigurasi Wajib Sebelum Menjalankan

1. **Siapkan `kala-app/.env`** (jangan commit ke Git):
   ```env
   EXPO_PUBLIC_FIREBASE_API_KEY=<FIREBASE_API_KEY>
   EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN=<PROJECT_ID>.firebaseapp.com
   EXPO_PUBLIC_FIREBASE_PROJECT_ID=kala-7b3ec
   EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET=<PROJECT_ID>.firebasestorage.app
   EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=<MESSAGING_SENDER_ID>
   EXPO_PUBLIC_FIREBASE_APP_ID=<FIREBASE_APP_ID>
   EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID=<GOOGLE_OAUTH_WEB_CLIENT_ID>
   EXPO_PUBLIC_R2_WORKER_URL=https://kala-r2-worker.<subdomain>.workers.dev
   ```
2. **File Android Lokal**:
   - `android/app/google-services.json` (unduh dari Firebase Console untuk `com.kala.memo`).
   - `android/keystore.properties` (salin dari `android/keystore.properties.example` untuk menandatangani build rilis dengan `kala-release.keystore`).
3. **Instalasi Dependensi**:
   ```bash
   cd /home/larona/Desktop/Proyek/memo/kala-app
   npm install
   ```
   *(File `.npmrc` sudah menyertakan `legacy-peer-deps=true` untuk menjaga kompatibilitas `react@19.3.0` di Expo SDK 58.)*

---

## Perintah Pengembangan, Build & OTA

```bash
export ANDROID_HOME="$HOME/Android/Sdk"
export PATH="$PATH:$ANDROID_HOME/platform-tools"
cd /home/larona/Desktop/Proyek/memo/kala-app

# Jalankan di emulator/perangkat Android (development)
npm run android

# Build APK Rilis ukuran ringkas (khusus arsitektur HP modern arm64-v8a)
cd android
./gradlew clean assembleRelease \
  -PreactNativeArchitectures=arm64-v8a \
  -Pexpo.useLegacyPackaging=true \
  -Pandroid.enableBundleCompression=true

# Kirim update JS/UI tanpa build APK baru (EAS Update OTA)
cd /home/larona/Desktop/Proyek/memo/kala-app
npx eas-cli update --channel production --message "Deskripsi pembaruan"
```

---

## Pemeriksaan Kualitas & Tes

```bash
cd /home/larona/Desktop/Proyek/memo/kala-app
npm run typecheck     # TypeScript strict (tsc --noEmit)
npm run lint          # ESLint
npm run format:check  # Cek format Prettier
npm test              # Jest unit tests
```
