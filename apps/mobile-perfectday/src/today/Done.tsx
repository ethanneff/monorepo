import { useTheme, View } from '@shared/components';
import { now as getNow } from '@shared/time';
import { useCallback, useEffect, useMemo } from 'react';
import { describeBlock } from '@/library/texts';
import { type ScreenProperties, useAppNavigation } from '@/navigation/routes';
import { Pet } from '@/pet/Pet';
import { ThenAndNow } from '@/progress/ThenAndNow';
import { getAppDay } from '@/rules/day';
import { countPoints, getLevel } from '@/rules/level';
import { getFirstDay } from '@/rules/misses';
import { getOccasion } from '@/rules/occasion';
import { getWeekdays } from '@/rules/pace';
import { compareWeeks } from '@/rules/progress';
import { countLately } from '@/rules/ramp';
import { ME } from '@/store/state';
import { type Store, useDay } from '@/store/store';
import { type Block } from '@/types';
import { Bar } from '@/ui/Bar';
import { BigButton } from '@/ui/BigButton';
import { count, formatDay } from '@/ui/format';
import { celebrate } from '@/ui/haptics';
import { Page } from '@/ui/Page';
import { Panel } from '@/ui/Panel';
import { Words } from '@/ui/Words';
import { DoneOffer } from './DoneOffer';

const PET_SIZE = 168;
/** The light circle behind it, or a yellow pet would vanish on yellow. */
const DISC = 236;

const sayLately = (block: Block, lately: number): string =>
  getWeekdays(block)
    ? `That is ${count(lately, 'time')} in the last four weeks.`
    : `That is ${lately} of the last 14 days.`;

/** The title and the line under it, which say more on the days that are special. */
const say = (
  state: Store,
  blockId: string,
  today: string,
): { note: string; title: string } => {
  const occasion = getOccasion(state, today);

  if (occasion?.kind === 'milestone') {
    return {
      note: `You began on ${formatDay(getFirstDay(state) ?? today)}, and you kept going.`,
      title: `${occasion.days} good days`,
    };
  }

  return occasion
    ? {
        note: 'Your first day back counts twice.',
        title: 'Good to have you back',
      }
    : {
        note: sayLately(
          state.blocks[blockId],
          countLately(state, blockId, today),
        ),
        title: `${describeBlock(state.blocks[blockId]).name} is done`,
      };
};

/** A finished block: how the pet grew, and how far the person has come. */
export const DoneScreen = ({ route }: ScreenProperties<'Done'>) => {
  const { blockId } = route.params;
  const state = useDay();
  const { colors } = useTheme();
  const navigation = useAppNavigation();
  const today = useMemo(() => getAppDay(getNow()), []);
  const occasion = getOccasion(state, today)?.kind;
  const points = countPoints(state);
  const { level, next, share } = getLevel(points);
  const earned = occasion === 'return' ? 2 : 1;
  const isNewLevel = level > getLevel(points - earned).level;
  const { note, title } = say(state, blockId, today);
  const profile = state.profiles[ME];
  const weeks = compareWeeks(state, today);

  useEffect(() => {
    celebrate();
  }, []);

  const leave = useCallback(() => {
    navigation.popToTop();
  }, [navigation]);

  return (
    <Page
      footer={
        <BigButton
          label="Enjoy your day"
          onPress={leave}
          tone="navy"
        />
      }
      header={
        <View gap={8}>
          {profile.hasPet ? (
            <View
              alignItems="center"
              alignSelf="center"
              backgroundColor={colors.chart3}
              borderRadius={DISC}
              height={DISC}
              justifyContent="center"
              width={DISC}
            >
              <Pet
                beat={points}
                level={level}
                mood="happy"
                name={profile.petName}
                size={PET_SIZE}
              />
            </View>
          ) : null}
          <Words
            align="center"
            title={title}
            variant="hero"
          />
          <Words
            align="center"
            title={note}
          />
        </View>
      }
      kind="full"
      tint="chart2"
    >
      <View gap={8}>
        <Words
          strong
          title={
            isNewLevel && profile.hasPet
              ? `${profile.petName} reached level ${level}`
              : `Level ${level}`
          }
        />
        <Bar share={share} />
        <Words
          color="mutedForeground"
          title={`${count(next, 'more finished block')} to level ${level + 1}`}
          variant="note"
        />
      </View>
      {occasion === 'return' ? (
        <Panel
          detail="Your level stayed, and every good day still counts."
          title="Nothing was lost"
        />
      ) : null}
      {occasion === 'milestone' && weeks ? <ThenAndNow weeks={weeks} /> : null}
      <DoneOffer
        blockId={blockId}
        today={today}
      />
    </Page>
  );
};
