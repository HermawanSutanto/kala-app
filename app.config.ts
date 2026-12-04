import type { ExpoConfig, ConfigContext } from 'expo/config';

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: 'Kala',
  slug: 'kala-r2-worker',
  version: '1.0.0',
  runtimeVersion: '1.0.0',
  scheme: 'kala',
  updates: {
    url: 'https://u.expo.dev/fabba171-1d97-41c1-aab4-b46bd3cbaaa5',
    enabled: true,
    checkAutomatically: 'ON_LOAD',
    fallbackToCacheTimeout: 0,
  },
  extra: {
    eas: {
      projectId: 'fabba171-1d97-41c1-aab4-b46bd3cbaaa5',
    },
  },
  orientation: 'portrait',
  icon: './assets/icon.png',
  userInterfaceStyle: 'automatic',
  android: {
    package: 'com.kala.memo',
    googleServicesFile: './android/app/google-services.json',
    softwareKeyboardLayoutMode: 'resize',
    adaptiveIcon: {
      backgroundColor: '#FCECE9',
      foregroundImage: './assets/android-icon-foreground.png',
      backgroundImage: './assets/android-icon-background.png',
      monochromeImage: './assets/android-icon-monochrome.png',
    },
    predictiveBackGestureEnabled: false,
    permissions: [
      'android.permission.CAMERA',
      'android.permission.READ_MEDIA_IMAGES',
      'android.permission.READ_EXTERNAL_STORAGE',
      'android.permission.WRITE_EXTERNAL_STORAGE',
      'android.permission.ACCESS_COARSE_LOCATION',
      'android.permission.ACCESS_FINE_LOCATION',
      'android.permission.POST_NOTIFICATIONS',
    ],
  },
  ios: {
    supportsTablet: false,
    bundleIdentifier: 'com.kala.memo',
  },
  plugins: [
    'expo-router',
    'expo-sqlite',
    'expo-asset',
    'expo-font',
    'expo-image',
    'expo-sharing',
    '@react-native-google-signin/google-signin',
    [
      'expo-notifications',
      {
        color: '#C85A4B',
      },
    ],
    [
      'expo-image-picker',
      {
        photosPermission: 'Kala membutuhkan akses galeri untuk memilih foto Daily PAP.',
        cameraPermission: 'Kala membutuhkan akses kamera untuk mengambil foto Daily PAP.',
      },
    ],
    [
      'expo-location',
      {
        locationWhenInUsePermission:
          'Kala menggunakan lokasi secara opsional untuk menandai foto di Peta Kenangan.',
      },
    ],
    [
      'expo-media-library',
      {
        photosPermission: 'Kala membutuhkan izin untuk menyimpan poster kolase ke galeri.',
        savePhotosPermission: 'Kala membutuhkan izin untuk menyimpan poster kolase ke galeri.',
      },
    ],
    './plugins/withKalaAndroidWidget',
  ],
  experiments: {
    typedRoutes: true,
  },
});
