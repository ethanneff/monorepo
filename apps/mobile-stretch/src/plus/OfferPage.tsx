import { Row, View } from '@shared/components';
import { type Package } from '@shared/services';
import { spacing } from '@shared/utils';
import { Fragment, useCallback, useMemo, useState } from 'react';
import { now } from '@/clock';
import { type Routes, useAppNavigation } from '@/navigation/routes';
import { usePermission } from '@/permission';
import { usePlanFailed } from '@/reminders';
import { getDay } from '@/rules/days';
import { useStretch } from '@/store/store';
import { ActionButton } from '@/ui/ActionButton';
import { Page } from '@/ui/Page';
import { TextAction } from '@/ui/TextAction';
import { useTextSize } from '@/ui/useTextSize';
import { Words } from '@/ui/Words';
import { words } from '@/words';
import { checkoutCopy } from './checkoutCopy';
import { CheckoutNotice } from './CheckoutNotice';
import { getOfferCopy } from './offerCopy';
import { OfferTop } from './OfferTop';
import { PendingPayment } from './PendingPayment';
import { PlanTerms } from './PlanTerms';
import { getPlanCopy } from './priceCopy';
import { TrialSteps } from './TrialSteps';
import { useCheckout } from './useCheckout';
import { useOfferCount } from './useOfferCount';
import { usePayment } from './usePayment';
import { usePlans } from './usePlans';

type Properties = Routes['Offer'] & {
  /** After the page about a payment. */
  readonly isNew?: boolean;
  readonly onClose: () => void;
};

/** From this text size on, the footer would cover the prices. */
const FULL_FOOTER = 1.3;

/** The offer, for someone without Oddquest+. */
export const OfferPage = ({
  feature,
  isNew = false,
  onClose,
  trigger,
}: Properties) => {
  const navigation = useAppNavigation();
  const { fontScale } = useTextSize();
  const isLarge = fontScale >= FULL_FOOTER;
  const plans = usePlans();
  const handleRetry = plans.retry;
  const { permission } = usePermission();
  const hasPlanFailed = usePlanFailed();
  const { buy, restore, status } = useCheckout(trigger);
  const payment = usePayment();
  const isPending = payment !== undefined && status !== 'buying';
  const [wasPending, setWasPending] = useState(isNew);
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

  const handleRestore = useCallback(() => {
    void restore(plans.items);
  }, [plans.items, restore]);

  const handlePrivacy = useCallback(() => {
    navigation.navigate('Legal', { page: 'privacy' });
  }, [navigation]);

  const handleTerms = useCallback(() => {
    navigation.navigate('Legal', { page: 'terms' });
  }, [navigation]);

  if (isPending && !wasPending) {
    setWasPending(true);
  }

  if (isPending) {
    return (
      <PendingPayment
        onClose={onClose}
        payment={payment}
      />
    );
  }

  const getMain = () => {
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

  // At the largest text this would fill the screen, so it scrolls with it, and
  // looks like the links it is with.
  const freePlan = isLarge ? (
    <TextAction
      onPress={onClose}
      title="Stay on the free plan"
    />
  ) : (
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
          {getMain()}
          {chosen ? (
            <PlanTerms
              isShort={isLarge}
              item={chosen}
            />
          ) : null}
          {isLarge ? null : freePlan}
        </Fragment>
      }
    >
      <OfferTop
        chosen={chosen}
        copy={copy}
        isNew={wasPending}
        onChoose={setPicked}
        plans={plans}
      />
      <CheckoutNotice
        onRestore={handleRestore}
        status={status}
      />
      {isLarge && chosen ? <Words title={getPlanCopy(chosen).renewal} /> : null}
      {chosen ? (
        <TrialSteps
          canRemind={permission === 'granted'}
          hasPlanFailed={hasPlanFailed}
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
