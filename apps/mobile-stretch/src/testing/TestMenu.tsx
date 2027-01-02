import { Button, ScrollView, Text, View } from '@shared/components';
import { now } from '@shared/time';
import { spacing } from '@shared/utils';
import { useCallback } from 'react';
import { useAppNavigation } from '@/navigation/routes';
import { getSavedStore } from './memory';
import { ScenarioButton } from './ScenarioButton';
import { scenarios } from './scenarios';

const sections: {
  items: { link: string; title: string }[];
  title: string;
}[] = [
  {
    items: [
      { link: 'new', title: 'First visit' },
      ...Object.entries(scenarios).map(([link, { result, title }]) => ({
        link,
        title: `${title}: streak ${result.streak}, level ${result.level}${result.isPlus ? ', Oddquest+' : ''}`,
      })),
    ],
    title: 'Days',
  },
  {
    items: [
      { link: 'free', title: 'Free, trial available' },
      { link: 'trialUsed', title: 'Free, trial used' },
      { link: 'trial', title: 'On the trial' },
      { link: 'plus', title: 'Oddquest+' },
      { link: 'cancelled', title: 'Cancelled, 5 days left' },
      { link: 'expired', title: 'Expired yesterday' },
      { link: 'refunded', title: 'Refunded' },
      { link: 'grace', title: 'Card failed, Oddquest+ still on' },
      { link: 'hold', title: 'Card failed, Oddquest+ off' },
      { link: 'failing', title: 'Payments fail' },
      { link: 'pending', title: 'Payments wait to be approved' },
      { link: 'offline', title: 'Store is offline' },
      { link: 'realStore', title: 'Use the real store' },
    ],
    title: 'Store',
  },
  {
    items: [
      { link: 'minor', title: 'Under 18' },
      { link: 'unverified', title: 'Google Play has to check it first' },
    ],
    title: 'Age, until you check again',
  },
  {
    items: [
      { link: 'updateOptional', title: 'An update is ready' },
      { link: 'updateRequired', title: 'This version is too old' },
    ],
    title: 'Update, until you leave the app and come back',
  },
  {
    items: [
      { link: 'clock?hours=1', title: 'An hour later' },
      { link: 'clock?days=1', title: 'A day later' },
      { link: 'clock?days=7', title: 'A week later' },
      { link: 'clock?days=-1', title: 'A day earlier' },
      { link: 'clock', title: 'The real time' },
    ],
    title: 'Clock',
  },
];

export const TestMenuScreen = () => {
  const navigation = useAppNavigation();

  const handleServices = useCallback(() => {
    navigation.navigate('Services');
  }, [navigation]);

  const handleGallery = useCallback(() => {
    navigation.navigate('Gallery');
  }, [navigation]);

  return (
    <ScrollView
      contentContainerStyle={{ gap: spacing.$8, padding: spacing.$16 }}
    >
      <Text title={`Clock: ${new Date(now()).toLocaleString('en-US')}`} />
      <Text title={`Stand-in store: ${getSavedStore()?.state ?? 'not set'}`} />
      {sections.map(({ items, title }) => (
        <View
          gap={spacing.$8}
          key={title}
          paddingTop={spacing.$16}
        >
          <Text
            title={title}
            variant="h4"
          />
          {items.map((item) => (
            <ScenarioButton
              key={item.link}
              link={item.link}
              title={item.title}
            />
          ))}
        </View>
      ))}
      <Button
        onPress={handleGallery}
        title="Gallery of parts"
        variant="outline"
      />
      <Button
        onPress={handleServices}
        title="Check services"
        variant="outline"
      />
    </ScrollView>
  );
};
