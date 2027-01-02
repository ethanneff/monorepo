import { useReducedMotion, View } from '@shared/components';
import { useEffect, useMemo, useRef } from 'react';
import Animated, {
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { Ellipse, Path, Svg } from 'react-native-svg';
import { type Mood } from '@/rules/mood';
import { drawPet, getLook, type Shape } from './shapes';

type Properties = {
  /** Changes with every tick, and makes it hop. */
  readonly beat?: number;
  readonly level: number;
  readonly mood: Mood;
  readonly name: string;
  readonly size: number;
};

const BREATH_MS = 1700;
const LEAP_MS = 140;

const feelings: Record<Mood, string> = {
  calm: 'smiles',
  happy: 'laughs with both arms up',
  need: 'looks up at you and needs something',
  sad: 'looks a little sad',
};

const getTurn = (turn?: { angle: number; x: number; y: number }): string =>
  turn ? `rotate(${turn.angle} ${turn.x} ${turn.y})` : '';

const renderShape = (shape: Shape, index: number) =>
  shape.kind === 'path' ? (
    <Path
      d={shape.d}
      fill={shape.fill ?? 'none'}

      key={index}
      opacity={shape.opacity}
      stroke={shape.stroke}
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={shape.width}
    />
  ) : (
    <Ellipse
      cx={shape.cx}
      cy={shape.cy}
      fill={shape.fill}

      key={index}
      opacity={shape.opacity}
      rx={shape.rx}
      ry={shape.ry}
      transform={getTurn(shape.turn)}
    />
  );

/** The little sun. It breathes, hops when something is ticked, and grows. */
export const Pet = ({ beat = 0, level, mood, name, size }: Properties) => {
  const isStill = useReducedMotion();
  const breath = useSharedValue(1);
  const lift = useSharedValue(0);
  const lastRef = useRef({ beat, mood });
  const shapes = useMemo(() => drawPet(level, mood), [level, mood]);
  const [x, y, width, height] = getLook(level).box;

  useEffect(() => {
    if (!isStill) {
      breath.value = withRepeat(
        withTiming(1.03, { duration: BREATH_MS }),
        -1,
        true,
      );
    }

    return () => {
      cancelAnimation(breath);
      breath.value = 1;
    };
  }, [breath, isStill]);

  useEffect(() => {
    const isNews =
      lastRef.current.beat !== beat || lastRef.current.mood !== mood;
    const isJoy = mood === 'happy';

    lastRef.current = { beat, mood };

    // A hop is how it answers what it is told, whoever told it.
    // eslint-disable-next-line react-you-might-not-need-an-effect/no-event-handler
    if (isStill || !isNews || mood === 'sad') {
      return;
    }

    const hop = withSequence(
      withTiming(isJoy ? -26 : -12, { duration: LEAP_MS }),
      withSpring(0, { damping: 9, stiffness: 220 }),
    );

    lift.value = isJoy
      ? withSequence(
          hop,
          withDelay(LEAP_MS, withTiming(-14, { duration: LEAP_MS })),
          withSpring(0),
        )
      : hop;
  }, [beat, isStill, lift, mood]);

  const style = useAnimatedStyle(() => ({
    transform: [{ translateY: lift.value }, { scaleY: breath.value }],
    transformOrigin: 'bottom',
  }));

  return (
    <View
      accessibilityLabel={`${name}, a little sun at level ${level}, ${feelings[mood]}`}
      accessibilityRole="image"
      accessible
      alignItems="center"
    >
      <Animated.View style={style}>
        <Svg
          height={size}
          viewBox={`${x} ${y} ${width} ${height}`}
          width={(size * width) / height}
        >
          {shapes.map((shape, index) => renderShape(shape, index))}
        </Svg>
      </Animated.View>
    </View>
  );
};
