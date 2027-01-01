'use client';

import { type ReactNode, useEffect, useRef, useState } from 'react';
import { Animated, Platform } from 'react-native';
import { useReducedMotion } from '../Theme/useReducedMotion';
import { useTheme } from '../Theme/useTheme';
import { View } from '../View/View';

type HalfProperties = {
  readonly color: string;
  readonly progress: Animated.Value;
  readonly side: 'left' | 'right';
  readonly size: number;
  readonly thickness: number;
};

const DURATION_MS = 360;

/**
Half a ring that turns into view from behind the other half. It is a whole ring
with one side cut off, because Android draws a line along the open side of half
a border.
*/
const Half = ({ color, progress, side, size, thickness }: HalfProperties) => {
  const isRight = side === 'right';
  const radius = size / 2;
  const rotate = progress.interpolate({
    extrapolate: 'clamp',
    inputRange: isRight ? [0, 0.5] : [0.5, 1],
    outputRange: isRight ? ['-180deg', '0deg'] : ['0deg', '180deg'],
  });

  return (
    <View
      height={size}
      left={isRight ? radius : 0}
      overflow="hidden"
      position="absolute"
      width={radius}
    >
      <Animated.View
        style={{
          height: size,
          left: isRight ? -radius : 0,
          position: 'absolute',
          transform: [{ rotate }],
          width: size,
        }}
      >
        <View
          height={size}
          left={radius}
          overflow="hidden"
          position="absolute"
          width={radius}
        >
          <View
            borderColor={color}
            borderRadius={radius}
            borderWidth={thickness}
            height={size}
            left={-radius}
            position="absolute"
            width={size}
          />
        </View>
      </Animated.View>
    </View>
  );
};

type ProgressRingProperties = {
  /** What is being measured, such as "Time Expansion Meter". */
  readonly accessibilityLabel: string;
  /** Shown in the middle. Screen readers hear only the label and the percent. */
  readonly children?: ReactNode;
  readonly color?: string;
  readonly size?: number;
  readonly thickness?: number;
  readonly trackColor?: string;
  /** From 0 to 1, or nothing while there is nothing to measure. */
  readonly value?: number;
};

// eslint-disable-next-line react/no-multi-comp
export const ProgressRing = ({
  accessibilityLabel,
  children,
  color: givenColor,
  size = 96,
  thickness = 10,
  trackColor,
  value,
}: ProgressRingProperties) => {
  const { colors } = useTheme();
  const color = givenColor ?? colors.primary;
  const isReduced = useReducedMotion();
  const clamped = Math.min(1, Math.max(0, value ?? 0));
  // eslint-disable-next-line react/hook-use-state
  const [progress] = useState(() => new Animated.Value(clamped));
  const isDrawnRef = useRef(false);

  useEffect(() => {
    if (isReduced) {
      progress.setValue(clamped);
    } else if (isDrawnRef.current) {
      Animated.timing(progress, {
        duration: DURATION_MS,
        toValue: clamped,
        useNativeDriver: Platform.OS !== 'web',
      }).start();
    }
    isDrawnRef.current = true;
    return () => {
      progress.stopAnimation();
    };
  }, [clamped, isReduced, progress]);

  return (
    <View
      accessibilityLabel={accessibilityLabel}
      accessibilityRole="progressbar"
      accessibilityValue={
        value === undefined
          ? undefined
          : { max: 100, min: 0, now: Math.round(clamped * 100) }
      }
      accessible
      alignItems="center"
      height={size}
      justifyContent="center"
      width={size}
    >
      <View
        absoluteFillObject
        borderColor={trackColor ?? colors.muted}
        borderRadius={size / 2}
        borderWidth={thickness}
      />
      <Half
        color={color}
        progress={progress}
        side="right"
        size={size}
        thickness={thickness}
      />
      <Half
        color={color}
        progress={progress}
        side="left"
        size={size}
        thickness={thickness}
      />
      {children}
    </View>
  );
};
