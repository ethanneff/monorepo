import { View } from '@shared/components';
import { useCallback, useState } from 'react';
import { Linking } from 'react-native';
import { type ScreenProperties, useAppNavigation } from '@/navigation/routes';
import { Page } from '@/ui/Page';
import { TextAction } from '@/ui/TextAction';
import { Words } from '@/ui/Words';
import { contact } from './contact';
import { privacy } from './privacy';
import { Section } from './Section';
import { terms } from './terms';

const pages = { privacy, terms };

const others = {
  privacy: { page: 'terms', title: 'Read the terms of use' },
  terms: { page: 'privacy', title: 'Read the privacy policy' },
} as const;

export const LegalScreen = ({ route }: ScreenProperties<'Legal'>) => {
  const { page } = route.params;
  const navigation = useAppNavigation();
  const [hasNoEmail, setHasNoEmail] = useState(false);
  const { sections, title, updated } = pages[page];
  const other = others[page];

  const handleOther = useCallback(() => {
    navigation.push('Legal', { page: other.page });
  }, [navigation, other.page]);

  const handleWrite = useCallback(async () => {
    try {
      await Linking.openURL(`mailto:${contact.email}?subject=Stretch`);
    } catch {
      setHasNoEmail(true);
    }
  }, []);

  return (
    <Page
      lead={`Last updated ${updated}`}
      title={title}
    >
      {sections.map((section) => (
        <Section
          key={section.title}
          section={section}
        />
      ))}
      <View>
        <TextAction
          onPress={handleWrite}
          title={`Write to ${contact.name}`}
        />
        {hasNoEmail ? (
          <Words
            size="detail"
            title={`This phone has no email app. The address is ${contact.email}.`}
          />
        ) : null}
        <TextAction
          onPress={handleOther}
          title={other.title}
        />
      </View>
    </Page>
  );
};
