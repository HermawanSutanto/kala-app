import React, { useEffect, useRef } from 'react';
import { Tabs, usePathname, useRouter } from 'expo-router';

import { FloatingGlassTabBar } from '@/components/navigation/FloatingGlassTabBar';
import { useAppStore } from '@/store/useAppStore';
import type { AppTabKey } from '@/types/domain.types';

const TAB_TO_PATH: Record<AppTabKey, '/' | '/archive' | '/dates' | '/space'> = {
  calendar: '/',
  archive: '/archive',
  dates: '/dates',
  space: '/space',
};

function pathToTabKey(pathname: string): AppTabKey {
  if (pathname.startsWith('/archive')) return 'archive';
  if (pathname.startsWith('/dates')) return 'dates';
  if (pathname.startsWith('/space')) return 'space';
  return 'calendar';
}

export default function TabsLayout() {
  const router = useRouter();
  const pathname = usePathname();
  const activeTab = useAppStore((s) => s.activeTab);
  const setActiveTab = useAppStore((s) => s.setActiveTab);

  const prevPathTabRef = useRef<AppTabKey>(pathToTabKey(pathname));

  // Sync programmatic store tab changes (submitPap, jumpToMapPhoto, WidgetPreviewModal) to Expo Router
  useEffect(() => {
    const currentRouteTab = pathToTabKey(pathname);
    if (activeTab !== currentRouteTab) {
      router.navigate(TAB_TO_PATH[activeTab]);
    }
  }, [activeTab, pathname, router]);

  // Sync OS back button / route change back into store
  useEffect(() => {
    const currentRouteTab = pathToTabKey(pathname);
    if (prevPathTabRef.current !== currentRouteTab) {
      prevPathTabRef.current = currentRouteTab;
      if (useAppStore.getState().activeTab !== currentRouteTab) {
        setActiveTab(currentRouteTab);
      }
    }
  }, [pathname, setActiveTab]);

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: 'transparent' },
      }}
      tabBar={() => (
        <FloatingGlassTabBar
          onNavigateRoute={(_routeName: string, tabKey: AppTabKey) => {
            setActiveTab(tabKey);
            router.navigate(TAB_TO_PATH[tabKey]);
          }}
        />
      )}
    >
      <Tabs.Screen name="index" options={{ title: 'Kalender' }} />
      <Tabs.Screen name="archive" options={{ title: 'Arsip' }} />
      <Tabs.Screen name="dates" options={{ title: 'Tanggal' }} />
      <Tabs.Screen name="space" options={{ title: 'Ruang' }} />
    </Tabs>
  );
}
