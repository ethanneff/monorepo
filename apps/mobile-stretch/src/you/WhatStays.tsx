import { View } from '@shared/components';
import { spacing } from '@shared/utils';
import { useCallback } from 'react';
import { Point } from '@/legal/Point';
import { useAppNavigation } from '@/navigation/routes';
import { SectionTitle } from '@/ui/SectionTitle';
import { TextAction } from '@/ui/TextAction';
import { Words } from '@/ui/Words';
import { getWhatStays, VENDORS } from './deletionText';

/** What deleting does not reach at once, as the privacy policy says it. */
export const WhatStays = ({ hasAccount }: { readonly hasAccount: boolean }) => {
  const navigation = useAppNavigation();

  const handlePolicy = useCallback(() => {
    navigation.navigate('Legal', { page: 'privacy' });
  }, [navigation]);

  return (
    <View gap={spacing.$12}>
      <SectionTitle title="What stays for a while" />
      {hasAccount ? <Words title={VENDORS} /> : null}
      <Words title="Some things carry only a random number, so we can’t tell which are yours. These stay:" />
      <View gap={spacing.$8}>
        {getWhatStays(hasAccount).map((point) => (
          <Point
            key={point}
            words={point}
          />
        ))}
      </View>
      <TextAction
        onPress={handlePolicy}
        title="Read the privacy policy"
      />
    </View>
  );
};
