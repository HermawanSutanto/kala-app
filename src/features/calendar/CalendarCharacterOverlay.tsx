import React, { useEffect } from 'react';
import { Pressable, StyleSheet } from 'react-native';
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import { AstronautSvg } from '@/components/feedback/AstronautSvg';
import { ComedyFrogSvg } from '@/components/feedback/ComedyFrogSvg';
import { KuyangSvg } from '@/components/feedback/KuyangSvg';
import { OrangeCatSvg } from '@/components/feedback/OrangeCatSvg';
import { SantaSleighSvg } from '@/components/feedback/SantaSleighSvg';
import { SnowmanFullSvg } from '@/components/feedback/SnowmanSvg';
import { CalendarAstronautOverlay } from '@/features/calendar/CalendarAstronautOverlay';
import { CalendarCatOverlay } from '@/features/calendar/CalendarCatOverlay';
import { CalendarFrogOverlay } from '@/features/calendar/CalendarFrogOverlay';
import { CalendarGhostIdle, CalendarGhostOverlay } from '@/features/calendar/CalendarGhostOverlay';
import { CalendarKuyangOverlay } from '@/features/calendar/CalendarKuyangOverlay';
import { CalendarSantaOverlay } from '@/features/calendar/CalendarSantaOverlay';
import { CalendarSnowmanOverlay } from '@/features/calendar/CalendarSnowmanOverlay';
import { triggerHaptic } from '@/utils/haptics.utils';
import type { CalendarCharacterId } from '@/types/domain.types';

interface CalendarCharacterIdleProps {
  character: CalendarCharacterId;
  visible: boolean;
  onPress: () => void;
}

type NonGhostCharacter = Exclude<CalendarCharacterId, 'none' | 'ghost'>;

const CHARACTER_ACCESSIBILITY_LABELS: Record<NonGhostCharacter, string> = {
  kuyang: 'Mainkan animasi Kuyang',
  santa: 'Mainkan animasi Kereta Santa',
  astronaut: 'Mainkan animasi Astronot Melayang',
  cat: 'Mainkan animasi Kucing Oranye',
  frog: 'Mainkan animasi Katak Komedi',
  snowman: 'Mainkan animasi Snowman Bersin',
};

/**
 * Renders the chosen decorative character docked at the bottom-left corner
 * of the Calendar card, only visible on the Calendar tab.
 */
export function CalendarCharacterIdle({
  character,
  visible,
  onPress,
}: CalendarCharacterIdleProps) {
  if (character === 'none') return null;

  if (character === 'ghost') {
    return <CalendarGhostIdle visible={visible} onPress={onPress} />;
  }

  return <AnimatedCornerCharacter character={character} visible={visible} onPress={onPress} />;
}

function AnimatedCornerCharacter({
  character,
  visible,
  onPress,
}: {
  character: NonGhostCharacter;
  visible: boolean;
  onPress: () => void;
}) {
  const reduceMotion = useReducedMotion();
  const opacity = useSharedValue(visible ? 1 : 0);
  const bob = useSharedValue(0);

  useEffect(() => {
    opacity.set(withTiming(visible ? 1 : 0, { duration: 280, easing: Easing.out(Easing.quad) }));
  }, [opacity, visible]);

  useEffect(() => {
    if (reduceMotion || !visible) {
      cancelAnimation(bob);
      bob.set(0);
      return;
    }
    const period =
      character === 'astronaut' || character === 'kuyang'
        ? 1700
        : character === 'frog' || character === 'cat'
          ? 1450
          : 1250;
    bob.set(
      withRepeat(
        withSequence(
          withTiming(1, { duration: period, easing: Easing.inOut(Easing.sin) }),
          withTiming(0, { duration: period, easing: Easing.inOut(Easing.sin) })
        ),
        -1,
        true
      )
    );
  }, [bob, character, reduceMotion, visible]);

  const containerStyle = useAnimatedStyle(() => {
    const tiltSpread =
      character === 'kuyang' || character === 'astronaut'
        ? 7
        : character === 'cat' || character === 'snowman'
          ? 5
          : 3.5;
    const bobLift =
      character === 'kuyang' || character === 'astronaut'
        ? 6
        : character === 'frog'
          ? 4
          : 3.5;

    return {
      opacity: opacity.value,
      transform: [
        { translateY: -bob.value * bobLift },
        { rotate: `${(bob.value - 0.5) * tiltSpread}deg` },
        { scale: 0.96 + opacity.value * 0.04 },
      ],
    };
  });

  const anchorStyle =
    character === 'santa'
      ? styles.santaIdleAnchor
      : character === 'kuyang'
        ? styles.kuyangIdleAnchor
        : character === 'astronaut'
          ? styles.astronautIdleAnchor
          : character === 'snowman'
            ? styles.snowmanIdleAnchor
            : styles.standardIdleAnchor;

  const pressableStyle =
    character === 'santa'
      ? styles.santaIdlePressable
      : character === 'kuyang'
        ? styles.kuyangIdlePressable
        : styles.standardIdlePressable;

  return (
    <Animated.View
      pointerEvents={visible ? 'box-none' : 'none'}
      style={[anchorStyle, containerStyle]}
    >
      <Pressable
        onPress={() => {
          triggerHaptic('light');
          onPress();
        }}
        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        accessibilityRole="button"
        accessibilityLabel={CHARACTER_ACCESSIBILITY_LABELS[character]}
        style={({ pressed }) => [
          pressableStyle,
          { transform: [{ scale: pressed ? 0.9 : 1 }] },
        ]}
      >
        {character === 'kuyang' ? (
          <KuyangSvg size={34} mode="roam" showGlow />
        ) : character === 'santa' ? (
          <SantaSleighSvg width={68} height={30} compact />
        ) : character === 'astronaut' ? (
          <AstronautSvg size={32} waveRight showThruster />
        ) : character === 'cat' ? (
          <OrangeCatSvg size={44} mode="peek" compact />
        ) : character === 'frog' ? (
          <ComedyFrogSvg size={46} mode="idle" showLilyPad={false} />
        ) : (
          <SnowmanFullSvg size={42} />
        )}
      </Pressable>
    </Animated.View>
  );
}

interface CalendarCharacterOverlayProps {
  character: CalendarCharacterId;
  playing: boolean;
  onFinish: () => void;
}

/**
 * Full-screen vignette-only transparent overlay dispatching to the selected
 * character's choreography with smooth fade-in and fade-out transitions.
 */
export function CalendarCharacterOverlay({
  character,
  playing,
  onFinish,
}: CalendarCharacterOverlayProps) {
  if (!playing || character === 'none') return null;

  switch (character) {
    case 'ghost':
      return <CalendarGhostOverlay playing={playing} onFinish={onFinish} />;
    case 'kuyang':
      return <CalendarKuyangOverlay playing={playing} onFinish={onFinish} />;
    case 'santa':
      return <CalendarSantaOverlay playing={playing} onFinish={onFinish} />;
    case 'astronaut':
      return <CalendarAstronautOverlay playing={playing} onFinish={onFinish} />;
    case 'cat':
      return <CalendarCatOverlay playing={playing} onFinish={onFinish} />;
    case 'frog':
      return <CalendarFrogOverlay playing={playing} onFinish={onFinish} />;
    case 'snowman':
      return <CalendarSnowmanOverlay playing={playing} onFinish={onFinish} />;
    default:
      return null;
  }
}

const styles = StyleSheet.create({
  kuyangIdleAnchor: {
    position: 'absolute',
    left: -2,
    bottom: -22,
    zIndex: 6,
  },
  kuyangIdlePressable: {
    width: 48,
    height: 58,
    alignItems: 'center',
    justifyContent: 'center',
  },
  santaIdleAnchor: {
    position: 'absolute',
    left: -6,
    bottom: -16,
    zIndex: 6,
  },
  santaIdlePressable: {
    width: 72,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  astronautIdleAnchor: {
    position: 'absolute',
    left: -2,
    bottom: -20,
    zIndex: 6,
  },
  snowmanIdleAnchor: {
    position: 'absolute',
    left: -2,
    bottom: -19,
    zIndex: 6,
  },
  standardIdleAnchor: {
    position: 'absolute',
    left: -4,
    bottom: -17,
    zIndex: 6,
  },
  standardIdlePressable: {
    width: 52,
    height: 52,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
