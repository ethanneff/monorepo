import { useTheme, View } from '@shared/components';
import { now as getNow } from '@shared/time';
import { useCallback, useEffect, useMemo } from 'react';
import { describeBlock } from '@/library/texts';
import { type ScreenProperties, useAppNavigation } from '@/navigation/routes';
import { Pet } from '@/pet/Pet';
import { ReminderOffer } from '@/reminders/ReminderOffer';
import { getDoneDays } from '@/rules/blocks';
import { getAppDay } from '@/rules/day';
import { getUsualTime } from '@/rules/due';
import { getLevel } from '@/rules/level';
import { getWeekdays } from '@/rules/pace';
import { compareWeeks } from '@/rules/progress';
import { countLately } from '@/rules/ramp';
import { ME } from '@/store/state';
import { useDay } from '@/store/store';
import { Bar } from '@/ui/Bar';
import { BigButton } from '@/ui/BigButton';
import { count } from '@/ui/format';
import { celebrate } from '@/ui/haptics';
import { Page } from '@/ui/Page';
import { Words } from '@/ui/Words';
import { WeekBox } from './WeekBox';

const PET_SIZE = 168;
/** The light circle behind it, or a yellow pet would vanish on yellow. */
const DISC = 236;

const sayLevel = (left: number | undefined, level: number): string =>
  left === undefined
    ? 'The highest level there is'
    : `${count(left, 'more finished block')} to level ${level + 1}`;

const sayLately = (blockId: string, lately: number): string =>
  getWeekdays(blockId)
    ? `That is ${count(lately, 'time')} in the last four weeks.`
    : `That is ${lately} of the last 14 days.`;

/** A finished block: how the pet grew, and how far the person has come. */
export const DoneScreen = ({ route }: ScreenProperties<'Done'>) => {
  const { blockId } = route.params;
  const state = useDay();
  const { colors } = useTheme();
  const navigation = useAppNavigation();
  const today = useMemo(() => getAppDay(getNow()), []);
  const done = getDoneDays(state).length;
  const { level, next, share } = getLevel(done);
  const isNewLevel = level > getLevel(done - 1).level;
  const profile = state.profiles[ME];
  const weeks = compareWeeks(state, today);
  const { name } = describeBlock(state.blocks[blockId]);
  // Whoever turned it on here still sees what they picked.
  const hasTime = useMemo(
    () => useDay.getState().blocks[blockId].remindAt !== undefined,
    [blockId],
  );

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
                beat={done}
                level={level}
                mood="happy"
                name={profile.petName}
                size={PET_SIZE}
              />
            </View>
          ) : null}
          <Words
            align="center"
            title={`${name} is done`}
            variant="hero"
          />
          <Words
            align="center"
            title={sayLately(blockId, countLately(state, blockId, today))}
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
          title={sayLevel(next, level)}
          variant="note"
        />
      </View>
      {weeks ? (
        <View
          borderColor={colors.border}
          borderRadius={20}
          borderWidth={1.5}
          flexDirection="row"
          flexWrap="wrap"
          gap={16}
          padding={16}
        >
          <WeekBox
            span={weeks.first}
            title="First week"
          />
          <WeekBox
            span={weeks.now}
            title="Last 7 days"
          />
        </View>
      ) : null}
      {hasTime || countLately(state, blockId, today) > 1 ? null : (
        <ReminderOffer
          blockId={blockId}
          start={getUsualTime(blockId)}
        />
      )}
    </Page>
  );
};
