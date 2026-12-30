import { Touchable, View } from '@shared/components';
import { spacing } from '@shared/utils';
import { memo, useCallback } from 'react';
import { useAppNavigation } from '@/navigation/routes';
import { Heading } from '@/ui/Heading';
import { Words } from '@/ui/Words';

type Properties = {
  /** Whether it has a recap to look back on. */
  readonly hasRecap: boolean;
  readonly title: string;
  readonly week: string;
};

const Title = ({ hasRecap, title, week }: Properties) => {
  const navigation = useAppNavigation();

  const handlePress = useCallback(() => {
    navigation.navigate('Recap', { week });
  }, [navigation, week]);

  return (
    <View
      // Without it, a row that wraps keeps its spare room under the title.
      alignContent="center"
      alignItems="center"
      columnGap={spacing.$16}
      flexDirection="row"
      flexWrap="wrap"
      justifyContent="space-between"
      // With or without its way back, so every week has the same room above.
      minHeight={spacing.$64}
      paddingTop={spacing.$16}
    >
      <Heading
        size="section"
        title={title}
      />
      {hasRecap ? (
        <Touchable
          accessibilityLabel={`Look back, ${title.toLowerCase()}`}
          accessibilityRole="button"
          activeOpacity={0.6}
          onPress={handlePress}
          style={{ justifyContent: 'center', minHeight: spacing.$48 }}
        >
          <Words
            color="primary"
            size="strong"
            title="Look back"
          />
        </Touchable>
      ) : null}
    </View>
  );
};

export const WeekTitle = memo(Title);
