import { View } from '@shared/components';
import { Fragment, useCallback, useEffect, useState } from 'react';
import { getLibraryBlock } from '@/library/blocks';
import { describeBlock } from '@/library/texts';
import { type ScreenProperties, useAppNavigation } from '@/navigation/routes';
import { getBlocks, getDoneDays } from '@/rules/blocks';
import { useDay } from '@/store/store';
import { PetHeader } from '@/today/PetHeader';
import { BigButton } from '@/ui/BigButton';
import { count } from '@/ui/format';
import { Page } from '@/ui/Page';
import { Panel } from '@/ui/Panel';
import { useIsShort } from '@/ui/useIsShort';
import { Words } from '@/ui/Words';
import { useIsPlus } from './access';
import { LegalLinks } from './LegalLinks';
import { PlanOption } from './PlanOption';
import { sayPlan } from './sayPlan';
import { useCheckout } from './useCheckout';
import { usePlans } from './usePlans';

const PET_SIZE = 100;
/** On a small phone the plans matter more. */
const SMALL = 64;
const TITLE = 'Open your whole day';
const points = [
  '✓ Any of the 19 blocks, and your own, when you want them',
  '✓ A reminder and history for each one',
  '✓ The weekly review of your whole day',
];

/** What Plus opens and costs. Staying with one free block is always there too. */
export const PlusScreen = ({ route }: ScreenProperties<'Plus'>) => {
  const wanted = getLibraryBlock(route.params?.id ?? '')?.name;
  const good = useDay((state) => new Set(getDoneDays(state)).size);
  const navigation = useAppNavigation();
  const isShort = useIsShort();
  const isPlus = useIsPlus();
  const first = useDay((state) => getBlocks(state).at(0));
  const { plans, retry, status } = usePlans();
  const { buy, isBusy, problem, restore } = useCheckout();
  const [pickedId, setPickedId] = useState<string>();
  const picked = plans.find(({ id }) => id === pickedId) ?? plans.at(0);

  const leave = useCallback(() => {
    // It was answered, so the offer of a new block rests for a week.
    useDay.getState().actions.waitWithBlock();
    navigation.goBack();
  }, [navigation]);
  const pay = useCallback(() => {
    if (picked) {
      void buy(picked);
    }
  }, [buy, picked]);
  const bringBack = useCallback(() => {
    void restore();
  }, [restore]);

  // Back to the block that was about to start, also when the store answers late.
  useEffect(() => {
    if (isPlus) {
      navigation.goBack();
    }
  }, [isPlus, navigation]);

  return (
    <Page
      bar={
        <Fragment>
          {picked ? (
            <BigButton
              disabled={isBusy}
              label={isBusy ? 'Asking the store…' : sayPlan(picked).action}
              onPress={pay}
            />
          ) : null}
          <BigButton
            label={
              first
                ? `Stay free with ${describeBlock(first).name}`
                : 'Stay free with one block'
            }
            onPress={leave}
            small
            tone="quiet"
          />
        </Fragment>
      }
      footer={
        <View gap={4}>
          {picked?.trialDays === undefined ? null : (
            <Words
              align="center"
              color="mutedForeground"
              title="We can remind you two days before the free time ends. Cancel in the store at least a day before it ends, and you pay nothing."
              variant="note"
            />
          )}
          <BigButton
            disabled={isBusy}
            label="Restore a purchase"
            onPress={bringBack}
            small
            tone="quiet"
          />
          <LegalLinks />
        </View>
      }
      header={
        <PetHeader
          fallback="Your whole day"
          mood="happy"
          note={
            good === 0
              ? 'One block is free for as long as you like. Plus opens the rest of your day.'
              : `${count(good, 'good day')} so far. One block stays free, and Plus opens the rest of your day.`
          }
          size={isShort ? SMALL : PET_SIZE}
          title={wanted === undefined ? TITLE : `Add ${wanted}`}
        />
      }
    >
      {status === 'loading' ? (
        <Words
          color="mutedForeground"
          title="Asking the store for its prices…"
        />
      ) : null}
      {status === 'unreachable' ? (
        <Panel
          action="Try again"
          detail="Your free block works as before."
          onPress={retry}
          title="The store doesn’t answer"
          tone="chart3"
        />
      ) : null}
      {plans.map((plan) => (
        <PlanOption
          isPicked={plan.id === picked?.id}
          key={plan.id}
          onPick={setPickedId}
          plan={plan}
        />
      ))}
      {problem === undefined ? null : (
        <Panel
          detail={problem}
          tone="chart3"
        />
      )}
      <View gap={2}>
        {points.map((point) => (
          <Words
            key={point}
            title={point}
          />
        ))}
      </View>
    </Page>
  );
};
