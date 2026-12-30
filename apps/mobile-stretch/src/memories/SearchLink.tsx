import { Touchable, useTheme, View } from '@shared/components';
import { useCallback } from 'react';
import { useAppNavigation } from '@/navigation/routes';
import { Glyph } from '@/ui/Glyph';
import { icons } from '@/ui/icons';
import { PlusMark } from '@/ui/PlusMark';
import { Words } from '@/ui/Words';

const TITLE = 'Search your memories';

/** Looks like the field it opens. For a free person it opens the offer. */
export const SearchLink = ({ isPlus }: { readonly isPlus: boolean }) => {
  const { borderRadius, colors, spacing } = useTheme();
  const navigation = useAppNavigation();

  const handlePress = useCallback(() => {
    if (isPlus) {
      navigation.navigate('Search');
    } else {
      navigation.navigate('Offer', { feature: 'search', trigger: 'feature' });
    }
  }, [isPlus, navigation]);

  return (
    <Touchable
      accessibilityLabel={isPlus ? TITLE : `${TITLE}, part of Oddquest+`}
      accessibilityRole="button"
      activeOpacity={0.6}
      onPress={handlePress}
      style={{
        alignItems: 'center',
        backgroundColor: colors.card,
        borderColor: colors.input,
        borderRadius: borderRadius.$16,
        borderWidth: 1,
        flexDirection: 'row',
        gap: spacing.$16,
        minHeight: spacing.$56,
        paddingHorizontal: spacing.$16,
        paddingVertical: spacing.$8,
      }}
    >
      <Glyph
        color={colors.mutedForeground}
        name={icons.search}
      />
      <View
        alignItems="center"
        columnGap={spacing.$8}
        flex={1}
        flexDirection="row"
        flexWrap="wrap"
        justifyContent="space-between"
        rowGap={spacing.$4}
      >
        <Words
          color="mutedForeground"
          title={TITLE}
        />
        {isPlus ? null : <PlusMark />}
      </View>
    </Touchable>
  );
};
