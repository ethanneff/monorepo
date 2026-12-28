import { useTheme, View } from '@shared/components';
import { useCallback } from 'react';
import { useAppNavigation } from '@/navigation/routes';
import { useStretch } from '@/store/store';
import { ActionButton } from '@/ui/ActionButton';
import { categories } from '@/ui/categories';
import { Glyph } from '@/ui/Glyph';
import { Page } from '@/ui/Page';
import { SectionTitle } from '@/ui/SectionTitle';
import { Words } from '@/ui/Words';
import { describeExtra, getExtraText } from './describeExtra';
import { Hero } from './Hero';
import { useExtras } from './useExtras';

/** What extra challenges are, for someone on the free plan. */
export const ExtrasPreview = () => {
  const { colors, spacing } = useTheme();
  const navigation = useAppNavigation();
  const { fresh } = useExtras({}, false);
  const prefersEasier = useStretch((state) => state.prefersEasier);
  const examples = fresh.map((challenge) => ({
    ...challenge,
    detail: describeExtra(challenge, prefersEasier),
    words: getExtraText(challenge, prefersEasier),
  }));

  const handleOffer = useCallback(() => {
    navigation.navigate('Offer', { feature: 'extras', trigger: 'feature' });
  }, [navigation]);

  return (
    <Page
      footer={
        <ActionButton
          onPress={handleOffer}
          title="See Stretch+"
        />
      }
    >
      <Hero
        lead="With Stretch+ you can take up to three extra challenges a day. Pick them by kind, or by how much time you have."
        title="Room for one more?"
      />
      <View gap={spacing.$16}>
        <SectionTitle title="You could pick from these today" />
        {examples.map(({ category, detail, id, words }) => (
          <View
            accessibilityLabel={`${words} ${detail}`}
            accessible
            flexDirection="row"
            gap={spacing.$16}
            key={id}
          >
            <Glyph
              color={colors[categories[category].color]}
              name={categories[category].icon}
              size={24}
            />
            <View
              flex={1}
              gap={spacing.$2}
            >
              <Words title={words} />
              <Words
                size="detail"
                title={detail}
              />
            </View>
          </View>
        ))}
      </View>
    </Page>
  );
};
