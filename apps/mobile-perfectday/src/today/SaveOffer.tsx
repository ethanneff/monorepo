import { View } from '@shared/components';
import { useCallback, useState } from 'react';
import { useAppNavigation } from '@/navigation/routes';
import { ME } from '@/store/state';
import { useDay } from '@/store/store';
import { BigButton } from '@/ui/BigButton';
import { Panel } from '@/ui/Panel';

/** Offers to keep the days in an account, once there are some to lose. */
export const SaveOffer = () => {
  const navigation = useAppNavigation();
  const { hasPet, petName } = useDay((state) => state.profiles[ME]);
  const [isGone, setIsGone] = useState(false);
  const save = useCallback(() => {
    navigation.navigate('SignIn');
  }, [navigation]);
  const close = useCallback(() => {
    setIsGone(true);
  }, []);

  return isGone ? null : (
    <View gap={10}>
      <Panel
        detail="Your days are only on this phone. With your email they come back on a new one. There is no password."
        title={hasPet ? `Keep ${petName} safe` : 'Keep your days safe'}
      />
      <BigButton
        label="Use my email"
        onPress={save}
        small
        tone="line"
      />
      <BigButton
        label="Not now"
        onPress={close}
        small
        tone="quiet"
      />
    </View>
  );
};
