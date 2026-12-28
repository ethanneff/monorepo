import { View } from '@shared/components';
import { spacing } from '@shared/utils';
import { Fragment, useCallback, useEffect, useMemo, useState } from 'react';
import { useAccess } from '@/access';
import { track } from '@/analytics';
import { now } from '@/clock';
import { type ScreenProperties, useAppNavigation } from '@/navigation/routes';
import { type LapseReason } from '@/services.types';
import { selectDone } from '@/store/selectors';
import { useStretch } from '@/store/store';
import { ActionButton } from '@/ui/ActionButton';
import { Announcement } from '@/ui/Announcement';
import { FooterActions } from '@/ui/FooterActions';
import { OptionTile } from '@/ui/OptionTile';
import { Page } from '@/ui/Page';
import { SectionTitle } from '@/ui/SectionTitle';
import { Words } from '@/ui/Words';
import { FactList } from './FactList';
import { getLapse } from './getLapse';
import { getLapseCopy, reasons } from './lapseCopy';

const THANKS = 'Thank you for telling us.';

/** After Stretch+ ended: what stays, one question, and the way back. */
export const LapseScreen = ({ route }: ScreenProperties<'Lapse'>) => {
  const navigation = useAppNavigation();
  const { isPlus } = useAccess();
  const access = useStretch((state) => state.access);
  const memories = useStretch((state) => selectDone(state).length);
  const wasAsked = useMemo(() => useStretch.getState().offers.lapseAsked, []);
  const [reason, setReason] = useState<LapseReason>();
  const [isAnswered, setIsAnswered] = useState(false);
  const isAsking = !wasAsked && !isAnswered;
  const { kept, lead, title } = getLapseCopy({
    ...getLapse(access, now()),
    memories,
    wasTrial: route.params?.wasTrial ?? false,
  });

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
    const { actions, offers } = useStretch.getState();

    if (!offers.lapseAsked) {
      actions.answerLapse(undefined);
    }
  }, []);

  const choose = useCallback(
    (id: LapseReason) => () => {
      setReason(id);
    },
    [],
  );

  const handleAnswer = useCallback(() => {
    useStretch.getState().actions.answerLapse(reason);
    track('lapse_answered', { reason });
    setIsAnswered(true);
  }, [reason]);

  const handleOffer = useCallback(() => {
    navigation.navigate('Offer', { trigger: 'feature' });
  }, [navigation]);

  return (
    <Page
      footer={
        isAsking ? (
          <FooterActions
            main={
              <ActionButton
                disabled={reason === undefined}
                onPress={handleAnswer}
                title="Answer"
              />
            }
            second={
              <ActionButton
                kind="quiet"
                onPress={leave}
                title="Skip"
              />
            }
          />
        ) : (
          <FooterActions
            main={
              <ActionButton
                onPress={leave}
                title="Carry on with the free plan"
              />
            }
            second={
              <ActionButton
                kind="quiet"
                onPress={handleOffer}
                title="See Stretch+ again"
              />
            }
          />
        )
      }
      lead={lead}
      title={title}
    >
      <View gap={spacing.$12}>
        <SectionTitle title="Everything you made is kept" />
        <FactList facts={kept} />
      </View>
      {isAsking ? (
        <View gap={spacing.$12}>
          <SectionTitle title="What made you stop?" />
          <View
            accessibilityLabel="What made you stop?"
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
        </View>
      ) : null}
      {isAnswered ? (
        <Fragment>
          <Announcement text={THANKS} />
          <Words
            size="strong"
            title={THANKS}
          />
        </Fragment>
      ) : null}
    </Page>
  );
};
