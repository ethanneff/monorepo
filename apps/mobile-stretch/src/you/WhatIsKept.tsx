import { type IconName, useTheme, View } from '@shared/components';
import { spacing } from '@shared/utils';
import { Glyph } from '@/ui/Glyph';
import { icons } from '@/ui/icons';
import { Words } from '@/ui/Words';

const facts: { detail: string; icon: IconName; title: string }[] = [
  {
    detail:
      'Your challenges, notes, answers, points, choices, current journey, and reminder time',
    icon: icons.backup,
    title: 'Saved to your account',
  },
  {
    detail: 'We never upload them. Export them if you want a copy.',
    icon: icons.phone,
    title: 'Photos stay on this phone',
  },
];

/** What an account keeps, and what it doesn't. */
export const WhatIsKept = () => {
  const { colors } = useTheme();

  return (
    <View gap={spacing.$16}>
      {facts.map(({ detail, icon, title }) => (
        <View
          accessibilityLabel={`${title}. ${detail}`}
          accessible
          flexDirection="row"
          gap={spacing.$16}
          key={title}
        >
          <Glyph
            color={colors.primary}
            name={icon}
          />
          <View
            flex={1}
            gap={spacing.$2}
          >
            <Words
              size="strong"
              title={title}
            />
            <Words
              size="detail"
              title={detail}
            />
          </View>
        </View>
      ))}
    </View>
  );
};
