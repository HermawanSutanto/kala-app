import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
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
import { OnThisDayModal } from '@/features/calendar/OnThisDayModal';
import { ComposerModal } from '@/features/composer/ComposerModal';
import { AddDateModal } from '@/features/dates/AddDateModal';
import { WelcomeOnboardingScreen } from '@/features/onboarding/OnboardingModal';
import { PhotoStackModal } from '@/features/photo-stack/PhotoStackModal';
import { RecapModal } from '@/features/recap/RecapModal';
import { CreateSpaceModal } from '@/features/spaces/CreateSpaceModal';
import { SpaceSwitcherModal } from '@/features/spaces/SpaceSwitcherModal';
import { WidgetPreviewModal } from '@/features/widgets/WidgetPreviewModal';
import { useAppStore } from '@/store/useAppStore';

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
                  <ComposerModal />
                  <PhotoStackModal />
                  <AddDateModal />
                  <RecapModal />
                  <OnThisDayModal />
                  <WidgetPreviewModal />
                  <ConfettiOverlay />
                  <GlassToast />
                </>
              ) : (
                <>
                  <WelcomeOnboardingScreen />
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
