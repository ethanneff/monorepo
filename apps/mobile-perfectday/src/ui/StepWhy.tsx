import { Touchable, useTheme, View } from '@shared/components';
import { openBrowserAsync } from 'expo-web-browser';
import { useCallback } from 'react';
import { describeStep } from '@/library/texts';
import { services } from '@/services';
import { type Step } from '@/types';
import { evidenceTexts } from './format';
import { Words } from './Words';

const open = async (address: string): Promise<void> => {
  try {
    await openBrowserAsync(address);
  } catch (error) {
    services.errors.capture(error);
  }
};

/** Why a step is there, how strong the evidence is, and where it comes from. */
export const StepWhy = ({ step }: { readonly step: Step }) => {
  const { colors } = useTheme();
  const { evidence, source, why = 'Your own step.' } = describeStep(step);
  const read = useCallback(() => {
    if (source !== undefined) {
      void open(source);
    }
  }, [source]);

  return (
    <View
      backgroundColor={colors.secondary}
      borderRadius={16}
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
      {source === undefined ? null : (
        <Touchable
          accessibilityLabel="Read the source"
          accessibilityRole="link"
          onPress={read}
          style={{ justifyContent: 'center', minHeight: 48 }}
        >
          <Words
            strong
            title="Read the source"
            variant="note"
          />
        </Touchable>
      )}
    </View>
  );
};
