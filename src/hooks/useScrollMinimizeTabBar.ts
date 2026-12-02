import { useRef } from 'react';
import type { NativeScrollEvent, NativeSyntheticEvent } from 'react-native';

import { useAppStore } from '@/store/useAppStore';

export function useScrollMinimizeTabBar() {
  const lastYRef = useRef(0);
  const tabMinimized = useAppStore((s) => s.tabMinimized);
  const setTabMinimized = useAppStore((s) => s.setTabMinimized);

  const handleScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const y = e.nativeEvent.contentOffset.y;
    const prev = lastYRef.current;

    if (y > 42 && y > prev + 6) {
      if (!tabMinimized) setTabMinimized(true);
    } else if (y < prev - 6 || y <= 14) {
      if (tabMinimized) setTabMinimized(false);
    }
    lastYRef.current = y;
  };

  return { handleScroll };
}
