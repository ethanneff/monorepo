import { View } from '@shared/components';
import { BigButton } from '@/ui/BigButton';
import { openPrivacy, openTerms } from './legal';

/** The terms and the privacy policy, wherever someone may want them first. */
export const LegalLinks = () => (
  <View
    flexDirection="row"
    flexWrap="wrap"
    justifyContent="center"
  >
    <BigButton
      hint="Terms of use"
      label="Terms"
      onPress={openTerms}
      small
      tone="quiet"
    />
    <BigButton
      hint="Privacy policy"
      label="Privacy"
      onPress={openPrivacy}
      small
      tone="quiet"
    />
  </View>
);
