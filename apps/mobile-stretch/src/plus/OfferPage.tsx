import { Row, View } from '@shared/components';
import { type Package } from '@shared/services';
import { spacing } from '@shared/utils';
import { Fragment, useCallback, useMemo, useState } from 'react';
import { now } from '@/clock';
import { type Routes, useAppNavigation } from '@/navigation/routes';
import { usePermission } from '@/permission';
import { getDay } from '@/rules/days';
import { useStretch } from '@/store/store';
import { ActionButton } from '@/ui/ActionButton';
import { Page } from '@/ui/Page';
import { TextAction } from '@/ui/TextAction';
import { useTextSize } from '@/ui/useTextSize';
import { Words } from '@/ui/Words';
import { words } from '@/words';
import { BenefitList } from './BenefitList';
import { checkoutCopy } from './checkoutCopy';
import { CheckoutNotice } from './CheckoutNotice';
import { Hero } from './Hero';
import { getOfferCopy } from './offerCopy';
import { PendingPayment } from './PendingPayment';
import { PlanList } from './PlanList';
import { PlanTerms } from './PlanTerms';
import { getPlanCopy } from './priceCopy';
import { TrialSteps } from './TrialSteps';
import { useCheckout } from './useCheckout';
import { useOfferCount } from './useOfferCount';
import { usePlans } from './usePlans';

type Properties = Routes['Offer'] & { readonly onClose: () => void };

/** The offer, for someone without Stretch+. */
export const OfferPage = ({ feature, onClose, trigger }: Properties) => {
  const navigation = useAppNavigation();
  const { isLarge, isShort } = useTextSize();
  const isCompact = isShort && !isLarge;
  const plans = usePlans();
  const handleRetry = plans.retry;
  const { permission } = usePermission();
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

  if (status === 'pending') {
    return <PendingPayment onClose={onClose} />;
  }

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
          <CheckoutNotice
            onRestore={handleRestore}
            status={status}
          />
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
      {/* All of it fits an iPhone SE: what it opens, both prices, and the button. */}
      <View gap={isCompact ? spacing.$16 : spacing.$24}>
        <Hero
          isCompact={isCompact}
          lead={copy.lead}
          title={copy.title}
        >
          <BenefitList
            benefits={copy.benefits}
            isCompact={isCompact}
          />
        </Hero>
        {isUnconfirmed ? null : (
          <PlanList
            chosen={chosen}
            onChoose={setPicked}
            plans={plans}
          />
        )}
      </View>
      {isLarge && chosen && !isUnconfirmed ? (
        <Words title={getPlanCopy(chosen).renewal} />
      ) : null}
      {chosen && !isUnconfirmed ? (
        <TrialSteps
          canRemind={permission === 'granted'}
          item={chosen}
        />
      ) : null}
      <View>
        {isLarge ? freePlan : null}
        <Row columnGap={spacing.$24}>
          {checkoutCopy[status]?.canRestore ? null : (
            <TextAction
              onPress={handleRestore}
              title={words.restore}
            />
          )}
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
