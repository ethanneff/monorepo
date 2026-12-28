import { Row, View } from '@shared/components';
import { type Package } from '@shared/services';
import { spacing } from '@shared/utils';
import { Fragment, useCallback, useMemo, useState } from 'react';
import { now } from '@/clock';
import { type Routes, useAppNavigation } from '@/navigation/routes';
import { getDay } from '@/rules/days';
import { useStretch } from '@/store/store';
import { ActionButton } from '@/ui/ActionButton';
import { Page } from '@/ui/Page';
import { TextAction } from '@/ui/TextAction';
import { useTextSize } from '@/ui/useTextSize';
import { Words } from '@/ui/Words';
import { BenefitList } from './BenefitList';
import { CheckoutNotice } from './CheckoutNotice';
import { Hero } from './Hero';
import { getOfferCopy } from './offerCopy';
import { PlanList } from './PlanList';
import { getPlanCopy } from './priceCopy';
import { TrialSteps } from './TrialSteps';
import { useCheckout } from './useCheckout';
import { useOfferCount } from './useOfferCount';
import { usePlans } from './usePlans';
import { useReminderPermission } from './useReminderPermission';

type Properties = Routes['Offer'] & { readonly onClose: () => void };

/** The offer, for someone without Stretch+. */
export const OfferPage = ({ feature, onClose, trigger }: Properties) => {
  const navigation = useAppNavigation();
  const { isLarge } = useTextSize();
  const plans = usePlans();
  const handleRetry = plans.retry;
  const { permission } = useReminderPermission();
  const { buy, check, restore, status } = useCheckout(trigger);
  const [picked, setPicked] = useState<Package>();
  const chosen =
    plans.items.find(({ id }) => id === picked?.id) ?? plans.items.at(0);
  const copy = useMemo(
    () =>
      getOfferCopy({
        feature,
        state: useStretch.getState(),
        today: getDay(now()),
        trigger,
      }),
    [feature, trigger],
  );

  useOfferCount({ feature, item: chosen, trigger });

  const handleBuy = useCallback(() => {
    if (chosen) {
      void buy(chosen);
    }
  }, [buy, chosen]);

  const handleCheck = useCallback(() => {
    void check();
  }, [check]);

  const handleRestore = useCallback(() => {
    void restore(plans.items);
  }, [plans.items, restore]);

  const handlePrivacy = useCallback(() => {
    navigation.navigate('Legal', { page: 'privacy' });
  }, [navigation]);

  const handleTerms = useCallback(() => {
    navigation.navigate('Legal', { page: 'terms' });
  }, [navigation]);

  const getFooter = () => {
    if (status === 'unconfirmed') {
      return (
        <ActionButton
          onPress={handleCheck}
          title="Check again"
        />
      );
    }

    if (plans.status === 'slow' || plans.status === 'unreachable') {
      return (
        <ActionButton
          onPress={handleRetry}
          title="Try again"
        />
      );
    }

    const { action = 'Getting the prices', terms } = chosen
      ? getPlanCopy(chosen)
      : {};

    return (
      <Fragment>
        <ActionButton
          disabled={status === 'restoring'}
          loading={!chosen || status === 'buying'}
          onPress={handleBuy}
          title={action}
        />
        {terms === undefined ? null : (
          <Words
            size="detail"
            textAlign="center"
            title={terms.replace('. ', '.\n')}
          />
        )}
      </Fragment>
    );
  };

  const freePlan = (
    <ActionButton
      kind="quiet"
      onPress={onClose}
      title="Stay on the free plan"
    />
  );

  return (
    <Page
      footer={
        <Fragment>
          <CheckoutNotice status={status} />
          {getFooter()}
          {isLarge ? null : freePlan}
        </Fragment>
      }
    >
      <Hero
        lead={copy.lead}
        title={copy.title}
      >
        <BenefitList benefits={copy.benefits} />
      </Hero>
      <PlanList
        chosen={chosen}
        onChoose={setPicked}
        plans={plans}
      />
      {chosen ? (
        <TrialSteps
          canRemind={permission === 'granted'}
          item={chosen}
        />
      ) : null}
      <View>
        {isLarge ? freePlan : null}
        <Row columnGap={spacing.$24}>
          <TextAction
            onPress={handleRestore}
            title="Restore purchases"
          />
          <TextAction
            onPress={handleTerms}
            title="Terms"
          />
          <TextAction
            onPress={handlePrivacy}
            title="Privacy"
          />
        </Row>
      </View>
    </Page>
  );
};
