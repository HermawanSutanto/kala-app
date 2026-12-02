import React from 'react';
import { Tabs, useRouter } from 'expo-router';

import { FloatingGlassTabBar } from '@/components/navigation/FloatingGlassTabBar';
import { useAppStore } from '@/store/useAppStore';
import type { AppTabKey } from '@/types/domain.types';

export default function TabsLayout() {
  const router = useRouter();
  const setActiveTab = useAppStore((s) => s.setActiveTab);

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: 'transparent' },
      }}
      tabBar={() => (
        <FloatingGlassTabBar
          onNavigateRoute={(routeName: string, tabKey: AppTabKey) => {
            setActiveTab(tabKey);
            if (routeName === 'index') router.navigate('/');
            else if (routeName === 'archive') router.navigate('/archive');
            else if (routeName === 'dates') router.navigate('/dates');
            else if (routeName === 'space') router.navigate('/space');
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
