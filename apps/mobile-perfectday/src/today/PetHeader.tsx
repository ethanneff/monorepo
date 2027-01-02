import { View } from '@shared/components';
import { type Need } from '@/library/types';
import { Pet } from '@/pet/Pet';
import { countPoints, getLevel } from '@/rules/level';
import { type Mood } from '@/rules/mood';
import { ME } from '@/store/state';
import { useDay } from '@/store/store';
import { sayMood } from '@/ui/format';
import { useIsLarge } from '@/ui/useIsLarge';
import { useIsShort } from '@/ui/useIsShort';
import { Words } from '@/ui/Words';

type Properties = {
  readonly beat?: number;
  /** What to call the page when there is no pet. */
  readonly fallback: string;
  readonly mood: Mood;
  readonly need?: Need;
  readonly note?: string;
  readonly size?: number;
  /** In place of what the pet would say. */
  readonly title?: string;
};

const SIZE = 190;
/** How much smaller it is on a small phone. */
const SMALL = 0.68;

/** The pet with what it needs, or only words for someone who hid it. */
export const PetHeader = ({
  beat,
  fallback,
  mood,
  need = 'play',
  note,
  size = SIZE,
  title,
}: Properties) => {
  const isLarge = useIsLarge();
  const isShort = useIsShort();
  const state = useDay();
  const { hasPet, petName } = Object.hasOwn(state.profiles, ME)
    ? state.profiles[ME]
    : { hasPet: false, petName: '' };
  const { level } = getLevel(countPoints(state));
  const says = title ?? sayMood(petName, mood, need);

  return (
    <View gap={6}>
      {hasPet ? (
        <View>
          <Words
            align="right"
            title={`Level ${level}`}
            variant="note"
          />
          <Pet
            beat={beat}
            level={level}
            mood={mood}
            name={petName}
            size={isShort ? size * SMALL : size}
          />
        </View>
      ) : null}
      <Words
        align={hasPet ? 'center' : 'left'}
        // Or the checklist would jump when a tick changes how many lines it takes.
        isLine={!isLarge && title === undefined}
        title={hasPet || mood === 'sad' ? says : fallback}
        variant="hero"
      />
      {note === undefined ? null : (
        <Words
          align={hasPet ? 'center' : 'left'}
          title={note}
        />
      )}
    </View>
  );
};
