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
import { SectionTitle } from '@/ui/SectionTitle';
import { TextAction } from '@/ui/TextAction';
import { useTextSize } from '@/ui/useTextSize';
import { Words } from '@/ui/Words';
import { CheckoutNotice } from './CheckoutNotice';
import { FactList } from './FactList';
import { Hero } from './Hero';
import { getOfferCopy } from './offerCopy';
import { PlanList } from './PlanList';
import { PlanTerms } from './PlanTerms';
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
  const isUnconfirmed = status === 'unconfirmed';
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

  const getMain = () => {
    if (isUnconfirmed) {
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

    return (
      <ActionButton
        disabled={status === 'restoring'}
        loading={!chosen || status === 'buying'}
        onPress={handleBuy}
        title={chosen ? getPlanCopy(chosen).action : 'Getting the prices'}
      />
    );
  };

  // At the largest text this would fill the screen, so it scrolls with it.
  const freePlan = isUnconfirmed ? null : (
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
          {getMain()}
          {chosen && !isUnconfirmed ? (
            <PlanTerms
              isShort={isLarge}
              item={chosen}
            />
          ) : null}
          {isLarge ? null : freePlan}
        </Fragment>
      }
    >
      <Hero
        lead={copy.lead}
        title={copy.title}
      />
      {isUnconfirmed ? null : (
        <PlanList
          chosen={chosen}
          onChoose={setPicked}
          plans={plans}
        />
      )}
      {isLarge && chosen && !isUnconfirmed ? (
        <Words title={getPlanCopy(chosen).renewal} />
      ) : null}
      <View gap={spacing.$12}>
        <SectionTitle title="What Stretch+ opens" />
        <FactList facts={copy.benefits} />
      </View>
      {chosen && !isUnconfirmed ? (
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
