---
description: Peta modul, konvensi Fabric/OTA/ESLint, dan verifikasi hemat token untuk kala-app.
---

# Kala App Rules (`kala-app/`)

## Peta Modul
- **Stack**: Expo SDK 58 / React Native 0.88 (New Architecture / Fabric), Expo Router tabs di `app/(tabs)/` (`index.tsx` Kalender, `explore.tsx` Galeri, `dates.tsx` Tanggal, `space.tsx` Ruang).
- **State & DB**: `src/store/useAppStore.ts` (~2.400 baris — wajib `grep` dulu) + SQLite repos di `src/db/`.
- **Services**: `src/services/` (`localNotification.service.ts`, `pushNotification.service.ts`, `firestoreSync.service.ts`, `r2Sync.service.ts`, `localBackup.service.ts`).
- **Kalender & SVG**: `src/features/calendar/` (`CalendarCharacterOverlay.tsx`, `CalendarCharacterModal.tsx`, `Calendar*Overlay.tsx`), artwork di `src/components/feedback/` (`*Svg.tsx`, `StreakFlame.tsx`).

## Konvensi Wajib
- **UI & Fabric**: Nol `shadow*`/`elevation` pada kartu atau modal; hindari SVG `<filter>`, `<feGaussianBlur>`, `<mask>`; selalu dukung `useReducedMotion()`.
- **OTA & Expo**: Jaga fitur baru 100% kompatibel EAS OTA (`npx eas-cli update --channel production`) kecuali user eksplisit meminta build native; jika menambah paket Expo gunakan `npx expo install <package>`.
- **Lint/TS Quirks**: Hindari synchronous `setState` di dalam `useEffect` (`react-hooks/set-state-in-effect`); gunakan `T[]` bukan `Array<T>`.

## Verifikasi Hemat Token
- Saat iterasi: lint file yang diubah saja (`npx eslint <file> --quiet`).
- Verifikasi akhir: `cd /home/larona/Desktop/Proyek/memo/kala-app && npx tsc --noEmit && npx eslint . --quiet && npx jest --runInBand --silent`.
