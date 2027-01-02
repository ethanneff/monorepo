import { useTheme, View } from '@shared/components';
import { now } from '@shared/time';
import { useCallback, useState } from 'react';
import { getLibraryBlock } from '@/library/blocks';
import { type ScreenProperties, useAppNavigation } from '@/navigation/routes';
import { getIsPlus } from '@/plus/access';
import { canStartBlock } from '@/rules/access';
import { getAppDay } from '@/rules/day';
import { isBlockOffered } from '@/rules/ramp';
import { useDay } from '@/store/store';
import { BigButton } from '@/ui/BigButton';
import { count, evidenceTexts, formatWeekdays } from '@/ui/format';
import { Page } from '@/ui/Page';
import { Panel } from '@/ui/Panel';
import { SourceLink } from '@/ui/SourceLink';
import { Words } from '@/ui/Words';
import { LaterStep } from './LaterStep';

/** What a ready-made block starts with, and what joins later. */
export const ReadyBlockScreen = ({ route }: ScreenProperties<'ReadyBlock'>) => {
  const { id } = route.params;
  const { colors } = useTheme();
  const navigation = useAppNavigation();
  const [known, setKnown] = useState<string[]>([]);
  const block = getLibraryBlock(id);

  const toggle = useCallback((stepId: string) => {
    setKnown((ids) =>
      ids.includes(stepId)
        ? ids.filter((other) => other !== stepId)
        : [...ids, stepId],
    );
  }, []);
  const isOpen = useDay((state) => isBlockOffered(state, getAppDay(now())));
  const start = useCallback(() => {
    const state = useDay.getState();
    const { actions } = state;

    if (!canStartBlock(state, getIsPlus())) {
      navigation.navigate('Plus');

      return;
    }

    actions.addLibraryBlock(id);

    for (const stepId of known) {
      actions.startStep(stepId);
    }

    navigation.popToTop();
  }, [id, known, navigation]);

  if (!block) {
    return null;
  }

  const first = block.steps.filter(({ isCore }) => isCore);

  return (
    <Page
      footer={
        isOpen ? (
          <BigButton
            label={`Start with ${count(first.length + known.length, 'step')}`}
            onPress={start}
          />
        ) : (
          <Panel detail="One new thing at a time. You can start this block once your newest one runs well, or from Monday if you added something this week." />
        )
      }
      header={
        <View gap={4}>
          <Words
            title={block.name}
            variant="hero"
          />
          <Words
            title={
              block.weekdays
                ? `${block.startsWhen}. Best on ${formatWeekdays(block.weekdays)}.`
                : `${block.startsWhen}.`
            }
          />
        </View>
      }
    >
      {block.care === undefined ? null : (
        <Panel
          detail={block.care}
          tone="chart3"
        />
      )}
      <Words
        title="Start with"
        variant="section"
      />
      {first.map((step, index) => (
        <View
          flexDirection="row"
          gap={12}
          key={step.id}
        >
          <View
            alignItems="center"
            backgroundColor={colors.background}
            borderRadius={15}
            height={30}
            justifyContent="center"
            width={30}
          >
            <Words
              strong
              title={String(index + 1)}
            />
          </View>
          <View
            flex={1}
            gap={2}
          >
            <Words
              strong
              title={step.name}
              variant="label"
            />
            <Words
              title={step.why}
              variant="note"
            />
            <Words
              color={step.evidence === 'early' ? 'mutedForeground' : 'accent'}
              strong
              title={evidenceTexts[step.evidence]}
              variant="note"
            />
            {step.source === undefined ? null : (
              <SourceLink
                name={step.name}
                source={step.source}
              />
            )}
          </View>
        </View>
      ))}
      <Words
        title="Joins later"
        variant="section"
      />
      {block.steps
        .filter(({ isCore }) => !isCore)
        .map((step) => (
          <LaterStep
            isPicked={known.includes(step.id)}
            key={step.id}
            onPick={toggle}
            step={step}
          />
        ))}
    </Page>
  );
};
