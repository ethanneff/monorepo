import { View } from '@shared/components';
import { type Need } from '@/library/blocks';
import { Pet } from '@/pet/Pet';
import { getDoneDays } from '@/rules/blocks';
import { getLevel } from '@/rules/level';
import { type Mood } from '@/rules/mood';
import { ME } from '@/store/state';
import { useDay } from '@/store/store';
import { sayMood } from '@/ui/format';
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
  const state = useDay();
  const { hasPet, petName } = Object.hasOwn(state.profiles, ME)
    ? state.profiles[ME]
    : { hasPet: false, petName: '' };
  const { level } = getLevel(getDoneDays(state).length);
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
            size={size}
          />
        </View>
      ) : null}
      <Words
        align={hasPet ? 'center' : 'left'}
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
