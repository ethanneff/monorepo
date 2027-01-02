import { useTheme, View } from '@shared/components';
import { type Package } from '@shared/services';
import { now } from '@shared/time';
import { spacing } from '@shared/utils';
import { Glyph } from '@/ui/Glyph';
import { SectionTitle } from '@/ui/SectionTitle';
import { Words } from '@/ui/Words';
import { getTrialSteps } from './priceCopy';

type Properties = {
  readonly canRemind: boolean;
  readonly hasPlanFailed: boolean;
  readonly item: Package;
};

/** What happens in the trial, day by day. Nothing for a plan without one. */
export const TrialSteps = ({ canRemind, hasPlanFailed, item }: Properties) => {
  const { colors } = useTheme();
  const steps = getTrialSteps({ canRemind, hasPlanFailed, item, now: now() });

  return steps.length === 0 ? null : (
    <View gap={spacing.$12}>
      <SectionTitle title="How the free days work" />
      <View>
        {steps.map(({ detail, icon, title }, index) => (
          <View
            accessibilityLabel={`${title}: ${detail}`}
            accessible
            flexDirection="row"
            gap={spacing.$16}
            key={title}
          >
            <View alignItems="center">
              <Glyph
                color={colors.primary}
                name={icon}
              />
              {index < steps.length - 1 ? (
                <View
                  backgroundColor={colors.border}
                  flex={1}
                  marginVertical={spacing.$4}
                  width={spacing.$2}
                />
              ) : null}
            </View>
            <View
              flex={1}
              paddingBottom={index < steps.length - 1 ? spacing.$16 : 0}
            >
              <Words
                size="strong"
                title={title}
              />
              <Words
                color="mutedForeground"
                title={detail}
              />
            </View>
          </View>
        ))}
      </View>
    </View>
  );
};
