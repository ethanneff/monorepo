import { useFocusEffect } from '@react-navigation/native';
import { View } from '@shared/components';
import { now } from '@shared/time';
import { spacing } from '@shared/utils';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useAccess } from '@/access';
import { track } from '@/analytics';
import { useAppNavigation } from '@/navigation/routes';
import { type LapseReason } from '@/services.types';
import { selectDone, selectLapseShown } from '@/store/selectors';
import { useStretch } from '@/store/store';
import { ActionButton } from '@/ui/ActionButton';
import { OptionTile } from '@/ui/OptionTile';
import { Page } from '@/ui/Page';
import { Reply } from '@/ui/Reply';
import { SectionTitle } from '@/ui/SectionTitle';
import { TextAction } from '@/ui/TextAction';
import { FactList } from './FactList';
import { FailedPayment } from './FailedPayment';
import { getLapse } from './getLapse';
import { getKept, getLapseCopy, reasons } from './lapseCopy';

const QUESTION = 'What made you stop?';
const THANKS = 'Thank you for telling us.';

/** After Oddquest+ ended: what stays, one question, and the way back. */
export const LapseScreen = () => {
  const navigation = useAppNavigation();
  const { isPlus } = useAccess();
  const access = useStretch((state) => state.access);
  const memories = useStretch((state) => selectDone(state).length);
  const wasAsked = useMemo(() => selectLapseShown(useStretch.getState()), []);
  const [reason, setReason] = useState<LapseReason>();
  const reasonRef = useRef<LapseReason>(undefined);
  const lapse = getLapse(access, now()) ?? { kind: 'plan' };

  const leave = useCallback(() => {
    if (navigation.canGoBack()) {
      navigation.goBack();
    } else {
      navigation.reset({ index: 0, routes: [{ name: 'Tabs' }] });
    }
  }, [navigation]);

  // A plan that came back leaves nothing to say here.
  useEffect(() => {
    if (isPlus) {
      leave();
    }
  }, [isPlus, leave]);

  // Being shown the question is being asked, however someone leaves. Saving it
  // on the way out is too late: the screen below would open this one again.
  useEffect(() => {
    useStretch.getState().actions.showLapse();
  }, []);

  // Someone can change the answer while the page is open, so it counts once
  // they go on.
  useFocusEffect(
    useCallback(
      () => () => {
        if (reasonRef.current === undefined) {
          return;
        }

        track('lapse_answered', { reason: reasonRef.current });
        reasonRef.current = undefined;
      },
      [],
    ),
  );

  const choose = useCallback(
    (id: LapseReason) => () => {
      useStretch.getState().actions.answerLapse(id);
      reasonRef.current = id;
      setReason(id);
    },
    [],
  );

  const handleOffer = useCallback(() => {
    navigation.navigate('Offer', { trigger: 'feature' });
  }, [navigation]);

  if (lapse.kind === 'payment') {
    return (
      <FailedPayment
        onClose={leave}
        wasTrial={lapse.wasTrial}
      />
    );
  }

  const { lead, title } = getLapseCopy(lapse);

  return (
    <Page
      footer={
        <ActionButton
          onPress={leave}
          title="Carry on with the free plan"
        />
      }
      lead={lead}
      title={title}
    >
      <View gap={spacing.$12}>
        <SectionTitle title="Everything you made is kept" />
        <FactList facts={getKept(memories)} />
      </View>
      {wasAsked ? null : (
        <View gap={spacing.$12}>
          <SectionTitle title={QUESTION} />
          <View
            accessibilityLabel={QUESTION}
            accessibilityRole="radiogroup"
            gap={spacing.$12}
          >
            {reasons.map(({ id, title: answer }) => (
              <OptionTile
                checked={id === reason}
                key={id}
                onPress={choose(id)}
                role="radio"
                title={answer}
              />
            ))}
          </View>
          <Reply text={reason === undefined ? '' : THANKS} />
        </View>
      )}
      <TextAction
        onPress={handleOffer}
        title="See Oddquest+ again"
      />
    </Page>
  );
};
