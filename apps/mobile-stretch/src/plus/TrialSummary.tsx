import { Row, View } from '@shared/components';
import { spacing } from '@shared/utils';
import { Fragment, useCallback, useState } from 'react';
import { refreshAccess } from '@/access';
import { useAppNavigation } from '@/navigation/routes';
import { services } from '@/services';
import { ActionButton } from '@/ui/ActionButton';
import { ChangeAnnouncement } from '@/ui/ChangeAnnouncement';
import { formatDay } from '@/ui/formatDay';
import { Notice } from '@/ui/Notice';
import { Page } from '@/ui/Page';
import { SectionTitle } from '@/ui/SectionTitle';
import { Stat } from '@/ui/Stat';
import { words } from '@/words';
import { FactList } from './FactList';
import { Hero } from './Hero';
import { getCancelPlace } from './storeName';
import { getNext, getStats } from './trialCopy';
import { TrialFeatures } from './TrialFeatures';
import { usePlans } from './usePlans';
import { type Trial } from './useTrial';

type Properties = { readonly trial: Trial };

/** What the trial gave, what happens when it ends, and both ways on. */
export const TrialSummary = ({ trial }: Properties) => {
  const navigation = useAppNavigation();
  const { items } = usePlans();
  const [canManage, setCanManage] = useState(true);
  const { endsOn, gains, packageId, willRenew } = trial;
  // Three fit a line of a small phone, and four make two lines of two.
  const stats = getStats(gains);
  const next = getNext(
    trial,
    items.find(({ id }) => id === packageId),
  );

  const handleBack = useCallback(() => {
    navigation.goBack();
  }, [navigation]);

  const handleManage = useCallback(async () => {
    try {
      setCanManage(true);
      await services.purchases.manage();
      await refreshAccess();
    } catch (error) {
      services.errors.capture(error);
      setCanManage(false);
    }
  }, []);

  return (
    <Page
      footer={
        <Fragment>
          {canManage ? null : (
            <Notice
              text={`We couldn’t open your plan. You can change or cancel it in ${getCancelPlace()}.`}
              tone="error"
            />
          )}
          <ActionButton
            onPress={handleBack}
            title={willRenew ? `Keep ${words.plus}` : 'Go back'}
          />
        </Fragment>
      }
      second={
        <ActionButton
          kind="quiet"
          onPress={handleManage}
          title={words.manage}
        />
      }
    >
      <Hero
        lead={
          stats.length === 0
            ? `All of ${words.plus} is open until ${formatDay(endsOn)}.`
            : undefined
        }
        title={stats.length === 0 ? 'Your free trial' : 'Your trial so far'}
      >
        {stats.length === 0 ? null : (
          <Row gap={stats.length === 3 ? spacing.$4 : spacing.$12}>
            {stats.map(({ label, value }) => (
              <Stat
                isOnGradient
                key={label}
                label={label}
                value={value}
              />
            ))}
          </Row>
        )}
      </Hero>
      <View gap={spacing.$12}>
        <SectionTitle title="What happens next" />
        <FactList facts={next} />
      </View>
      <ChangeAnnouncement text={willRenew ? undefined : next[0].text} />
      <TrialFeatures gains={gains} />
    </Page>
  );
};
