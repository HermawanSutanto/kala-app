import React, { useCallback, useEffect, useRef } from 'react';
import { Alert, AppState, type AppStateStatus, StyleSheet, View } from 'react-native';
import * as Linking from 'expo-linking';
import * as Notifications from 'expo-notifications';
import { useFonts } from 'expo-font';
import { PlusJakartaSans_500Medium } from '@expo-google-fonts/plus-jakarta-sans/500Medium';
import { PlusJakartaSans_600SemiBold } from '@expo-google-fonts/plus-jakarta-sans/600SemiBold';
import { PlusJakartaSans_700Bold } from '@expo-google-fonts/plus-jakarta-sans/700Bold';
import { PlusJakartaSans_800ExtraBold } from '@expo-google-fonts/plus-jakarta-sans/800ExtraBold';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { ConfettiOverlay } from '@/components/feedback/ConfettiOverlay';
import { ErrorBoundary } from '@/components/feedback/ErrorBoundary';
import { KalaSplashOverlay } from '@/components/feedback/KalaSplashOverlay';
import { AmbientBackground } from '@/components/glass/AmbientBackground';
import { GlassToast } from '@/components/glass/GlassToast';
import { KeyboardInputPreviewBar } from '@/components/ui/KeyboardInputPreviewBar';
import { checkAndFetchOtaUpdate, reloadForOtaUpdate } from '@/services/otaUpdate.service';
import { OnThisDayModal } from '@/features/calendar/OnThisDayModal';
import { YearHeatmapModal } from '@/features/calendar/YearHeatmapModal';
import { CloudMigrationModal } from '@/features/auth/CloudMigrationModal';
import { ComposerModal } from '@/features/composer/ComposerModal';
import { AddDateModal } from '@/features/dates/AddDateModal';
import { InsightsModal } from '@/features/insights/InsightsModal';
import { WelcomeOnboardingScreen } from '@/features/onboarding/OnboardingModal';
import { PhotoStackModal } from '@/features/photo-stack/PhotoStackModal';
import { RecapModal } from '@/features/recap/RecapModal';
import { CreateSpaceModal } from '@/features/spaces/CreateSpaceModal';
import { JoinSpaceModal } from '@/features/spaces/JoinSpaceModal';
import { MembersModal } from '@/features/spaces/MembersModal';
import { ShareSpaceModal } from '@/features/spaces/ShareSpaceModal';
import { SpaceSwitcherModal } from '@/features/spaces/SpaceSwitcherModal';
import { MemoryStoryModal } from '@/features/stories/MemoryStoryModal';
import { TrashModal } from '@/features/trash/TrashModal';
import { WidgetPreviewModal } from '@/features/widgets/WidgetPreviewModal';
import { useAppStore } from '@/store/useAppStore';

function handleWidgetDeepLink(url: string) {
  const parsed = Linking.parse(url);
  const params = parsed.queryParams ?? {};
  const action = typeof params.action === 'string' ? params.action : '';
  const spaceId = typeof params.spaceId === 'string' ? params.spaceId : '';
  const dateKey = typeof params.dateKey === 'string' ? params.dateKey : '';
  const rawCode = typeof params.code === 'string' ? params.code : '';
  const path = (parsed.path ?? '').replace(/^\/+/, '');

  const store = useAppStore.getState();
  if (!store.isReady || !store.onboardingCompleted) return;

  if (path.startsWith('invite/') || action === 'invite') {
    const inviteCode = path.startsWith('invite/')
      ? path.slice('invite/'.length)
      : rawCode;
    store.setActiveTab('space');
    store.setJoinSpaceModalOpen(true, inviteCode);
    return;
  }

  if (spaceId && store.spaces.some((s) => s.id === spaceId) && store.activeSpaceId !== spaceId) {
    store.switchSpace(spaceId);
  }

  if (action === 'compose') {
    store.setActiveTab('calendar');
    store.openComposer();
  } else if (action === 'open-photo' && dateKey) {
    store.setActiveTab('calendar');
    store.openPhotoStack(dateKey, 0);
  }
}

export default function RootLayout() {
  const [fontsLoaded] = useFonts({
    PlusJakartaSans_500Medium,
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
    PlusJakartaSans_800ExtraBold,
  });

  const isReady = useAppStore((s) => s.isReady);
  const onboardingCompleted = useAppStore((s) => s.onboardingCompleted);
  const darkMode = useAppStore((s) => s.darkMode);
  const bootstrap = useAppStore((s) => s.bootstrap);

  useEffect(() => {
    void bootstrap();
  }, [bootstrap]);

  const appReady = fontsLoaded && isReady;
  const prevAppStateRef = useRef<AppStateStatus | string | null | undefined>(
    AppState.currentState ?? 'active'
  );
  const otaPromptShownRef = useRef(false);
  const lastOtaCheckAtRef = useRef(0);
  const lastForegroundSyncAtRef = useRef(0);

  const runSilentOtaCheck = useCallback(async () => {
    if (otaPromptShownRef.current) return;
    const now = Date.now();
    if (now - lastOtaCheckAtRef.current < 5 * 60_000) return;
    lastOtaCheckAtRef.current = now;

    const result = await checkAndFetchOtaUpdate();
    if (result.status !== 'ready_to_reload' || otaPromptShownRef.current) return;

    otaPromptShownRef.current = true;
    Alert.alert(
      'Pembaruan Tersedia',
      'Versi baru Kala sudah siap digunakan. Muat ulang sekarang?',
      [
        { text: 'Nanti', style: 'cancel' },
        {
          text: 'Muat Ulang',
          onPress: () => {
            void reloadForOtaUpdate();
          },
        },
      ]
    );
  }, []);

  useEffect(() => {
    if (!appReady || !onboardingCompleted) return;
    void Linking.getInitialURL().then((initial) => {
      if (initial) handleWidgetDeepLink(initial);
    });
    const linkSub = Linking.addEventListener('url', ({ url }) => {
      handleWidgetDeepLink(url);
    });
    const notifSub = Notifications.addNotificationResponseReceivedListener((response) => {
      const rawData = response.notification.request.content.data as
        | { action?: unknown; spaceId?: unknown; dateKey?: unknown }
        | undefined;
      if (rawData?.action === 'open-photo' && typeof rawData.dateKey === 'string') {
        const store = useAppStore.getState();
        if (
          typeof rawData.spaceId === 'string' &&
          store.spaces.some((s) => s.id === rawData.spaceId) &&
          store.activeSpaceId !== rawData.spaceId
        ) {
          store.switchSpace(rawData.spaceId);
        }
        store.setActiveTab('calendar');
        store.openPhotoStack(rawData.dateKey, 0);
      }
    });

    void runSilentOtaCheck();

    const appStateSub = AppState.addEventListener('change', (nextState) => {
      const prev = prevAppStateRef.current;
      prevAppStateRef.current = nextState;
      if ((prev === 'background' || prev === 'inactive') && nextState === 'active') {
        const store = useAppStore.getState();
        store.refreshWidgetSnapshot();
        const now = Date.now();
        if (
          store.authUser &&
          (store.pendingSyncCount > 0 || now - lastForegroundSyncAtRef.current > 15_000)
        ) {
          lastForegroundSyncAtRef.current = now;
          void store.triggerCloudSync();
        }
        void runSilentOtaCheck();
      }
    });

    return () => {
      linkSub.remove();
      notifSub.remove();
      appStateSub.remove();
    };
  }, [appReady, onboardingCompleted, runSilentOtaCheck]);

  return (
    <GestureHandlerRootView style={styles.flex}>
      <SafeAreaProvider>
        <ErrorBoundary>
          <StatusBar style={darkMode ? 'light' : 'dark'} />
          <View style={styles.flex}>
            <AmbientBackground />
            {appReady ? (
              onboardingCompleted ? (
                <>
                  <Stack
                    screenOptions={{
                      headerShown: false,
                      contentStyle: { backgroundColor: 'transparent' },
                      animation: 'fade',
                    }}
                  >
                    <Stack.Screen name="(tabs)" />
                  </Stack>

                  {/* Global Floating Liquid Glass Sheets & Feedback */}
                  <SpaceSwitcherModal />
                  <CreateSpaceModal />
                  <JoinSpaceModal />
                  <ShareSpaceModal />
                  <CloudMigrationModal />
                  <MembersModal />
                  <ComposerModal />
                  <PhotoStackModal />
                  <AddDateModal />
                  <RecapModal />
                  <InsightsModal />
                  <YearHeatmapModal />
                  <MemoryStoryModal />
                  <TrashModal />
                  <OnThisDayModal />
                  <WidgetPreviewModal />
                  <ConfettiOverlay />
                  <KeyboardInputPreviewBar />
                  <GlassToast />
                </>
              ) : (
                <>
                  <WelcomeOnboardingScreen />
                  <KeyboardInputPreviewBar />
                  <GlassToast />
                </>
              )
            ) : null}

            <KalaSplashOverlay ready={appReady} />
          </View>
        </ErrorBoundary>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
});
