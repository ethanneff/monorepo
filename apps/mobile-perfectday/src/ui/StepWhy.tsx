import { useTheme, View } from '@shared/components';
import { describeStep } from '@/library/texts';
import { radius } from '@/theme';
import { type Step } from '@/types';
import { evidenceTexts } from './format';
import { SourceLink } from './SourceLink';
import { Words } from './Words';

/** Why a step is there, how strong the evidence is, and where it comes from. */
export const StepWhy = ({ step }: { readonly step: Step }) => {
  const { colors } = useTheme();
  const { evidence, source, why = 'Your own step.' } = describeStep(step);

  return (
    <View
      backgroundColor={colors.secondary}
      borderRadius={radius.box}
      gap={4}
      marginBottom={8}
      paddingHorizontal={16}
      paddingVertical={12}
    >
      <Words title={why} />
      {evidence === undefined ? null : (
        <Words
          color={evidence === 'early' ? 'mutedForeground' : 'accent'}
          strong
          title={evidenceTexts[evidence]}
          variant="note"
        />
      )}
      {source === undefined ? null : <SourceLink source={source} />}
    </View>
  );
};
