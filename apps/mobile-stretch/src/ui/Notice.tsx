import { useTheme, View } from '@shared/components';
import { use, useCallback, useRef } from 'react';
import { type HostInstance } from 'react-native';
import { Announcement } from './Announcement';
import { Glyph } from './Glyph';
import { icons } from './icons';
import { RevealContext } from './reveal';
import { type Action, TextAction } from './TextAction';
import { Words } from './Words';

type Properties = {
  readonly action?: Action;
  /**
  For the answer to something the person just did. It is read out and scrolled
  into view, as an error is.
  */
  readonly isNew?: boolean;
  readonly text: string;
  readonly tone?: 'error' | 'info' | 'offline';
};

/**
Goes in the page, next to what it is about, and never in a footer: at the
largest text it would hide the page there.
*/
export const Notice = ({
  action,
  isNew = false,
  text,
  tone = 'info',
}: Properties) => {
  const { borderRadius, colors, spacing } = useTheme();
  const { show } = use(RevealContext);
  const ref = useRef<HostInstance>(null);
  const shownRef = useRef<string>(undefined);
  const handleAction = action?.onPress;
  const isError = tone === 'error';
  const isAnswer = isError || isNew;

  // Only once, as it also moves when something above it grows.
  const handleLayout = useCallback(() => {
    if (shownRef.current === text) return;

    shownRef.current = text;
    show(ref.current);
  }, [show, text]);

  return (
    <View
      backgroundColor={colors.muted}
      borderRadius={borderRadius.$16}
      collapsable={false}
      flexDirection="row"
      gap={spacing.$12}
      onLayout={isAnswer ? handleLayout : undefined}
      paddingHorizontal={spacing.$16}
      ref={ref}
    >
      {isAnswer ? <Announcement text={text} /> : null}
      <View paddingVertical={spacing.$16}>
        <Glyph
          color={isError ? colors.destructive : colors.mutedForeground}
          name={icons[tone]}
        />
      </View>
      <View
        flex={1}
        paddingBottom={action ? 0 : spacing.$16}
        paddingTop={spacing.$16}
      >
        <View
          accessibilityLabel={text}
          accessibilityRole={isError ? 'alert' : 'text'}
          accessible
        >
          <Words title={text} />
        </View>
        {action && handleAction ? (
          <TextAction
            onPress={handleAction}
            title={action.title}
          />
        ) : null}
      </View>
    </View>
  );
};
