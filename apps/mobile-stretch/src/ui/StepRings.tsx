import { View } from '@shared/components';
import { spacing } from '@shared/utils';
import { StepRing } from './StepRing';
import { Words } from './Words';

type Properties = {
  readonly count: number;
  /** The step on screen, from 1. */
  readonly step: number;
};

const SMALLEST = 8;
const STEP = 8;

const getState = (ring: number, step: number) => {
  if (ring === step) return 'new';

  return ring < step ? 'done' : 'ahead';
};

/** Each step adds a ring around the ones before it. */
export const StepRings = ({ count, step }: Properties) => {
  const title = `Step ${step} of ${count}`;
  const size = SMALLEST + STEP * (count - 1);

  return (
    <View
      accessibilityLabel={title}
      accessibilityRole="progressbar"
      accessibilityValue={{ max: count, min: 0, now: step }}
      accessible
      alignItems="center"
      flexDirection="row"
      gap={spacing.$12}
    >
      <View
        alignItems="center"
        height={size}
        justifyContent="center"
        width={size}
      >
        {Array.from({ length: count }, (_, index) => (
          <StepRing
            key={index}
            position={index / Math.max(1, count - 1)}
            size={SMALLEST + STEP * index}
            state={getState(index + 1, step)}
          />
        ))}
      </View>
      <Words
        size="detail"
        title={title}
      />
    </View>
  );
};
