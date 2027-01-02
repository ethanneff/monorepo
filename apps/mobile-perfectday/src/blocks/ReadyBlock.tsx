import { useTheme, View } from '@shared/components';
import { useCallback, useState } from 'react';
import { getLibraryBlock } from '@/library/blocks';
import { type ScreenProperties, useAppNavigation } from '@/navigation/routes';
import { useDay } from '@/store/store';
import { BigButton } from '@/ui/BigButton';
import { evidenceTexts } from '@/ui/format';
import { Page } from '@/ui/Page';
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
  const start = useCallback(() => {
    const { actions } = useDay.getState();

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
        <BigButton
          label={`Start with ${first.length + known.length} steps`}
          onPress={start}
        />
      }
      header={
        <View gap={4}>
          <Words
            title={block.name}
            variant="hero"
          />
          <Words title="You start small. The rest joins one at a time, when you’re ready." />
        </View>
      }
    >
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
