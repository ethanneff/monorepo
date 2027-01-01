import { Touchable, useTheme, View } from '@shared/components';
import { useCallback } from 'react';
// The shared one can't be seen through.
// eslint-disable-next-line no-restricted-imports
import { ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { cardShape, scrim } from '@/theme';
import { ActionButton } from './ActionButton';
import { type Asked } from './confirm';
import { Heading } from './Heading';
import { Words } from './Words';

const WIDEST = 400;

/** A question over a dimmed screen. A tap beside it keeps things as they are. */
export const QuestionCard = ({ question }: { readonly question: Asked }) => {
  const { colors, spacing } = useTheme();
  const insets = useSafeAreaInsets();
  const {
    action,
    answer,
    detail,
    isDestructive = false,
    keep,
    title,
  } = question;

  const handleYes = useCallback(() => {
    answer(true);
  }, [answer]);

  const handleKeep = useCallback(() => {
    answer(false);
  }, [answer]);

  return (
    <ScrollView
      bounces={false}
      contentContainerStyle={{
        flexGrow: 1,
        justifyContent: 'center',
        paddingBottom: insets.bottom + spacing.$24,
        paddingHorizontal: spacing.$24,
        paddingTop: insets.top + spacing.$24,
      }}
      style={{ backgroundColor: scrim }}
    >
      <Touchable
        accessible={false}
        importantForAccessibility="no"
        onPress={handleKeep}
        style={{ bottom: 0, left: 0, position: 'absolute', right: 0, top: 0 }}
        withoutFeedback
      />
      <View
        accessibilityViewIsModal
        alignSelf="center"
        backgroundColor={colors.popover}
        borderColor={colors.input}
        borderWidth={1}
        gap={spacing.$24}
        maxWidth={WIDEST}
        onAccessibilityEscape={handleKeep}
        padding={spacing.$24}
        style={cardShape}
        width="100%"
      >
        <View gap={spacing.$8}>
          <Heading
            size="section"
            title={title}
          />
          {detail === undefined ? null : (
            <Words
              color="mutedForeground"
              title={detail}
            />
          )}
        </View>
        <View gap={spacing.$8}>
          {keep === undefined ? null : (
            <ActionButton
              kind={isDestructive ? 'main' : 'choice'}
              onPress={handleKeep}
              title={keep}
            />
          )}
          <ActionButton
            kind={isDestructive ? 'destructive' : 'main'}
            onPress={handleYes}
            title={action}
          />
        </View>
      </View>
    </ScrollView>
  );
};
