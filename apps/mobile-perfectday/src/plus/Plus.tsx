import { View } from '@shared/components';
import { useCallback, useEffect, useState } from 'react';
import { describeBlock } from '@/library/texts';
import { useAppNavigation } from '@/navigation/routes';
import { getBlocks } from '@/rules/blocks';
import { useDay } from '@/store/store';
import { PetHeader } from '@/today/PetHeader';
import { BigButton } from '@/ui/BigButton';
import { Page } from '@/ui/Page';
import { Panel } from '@/ui/Panel';
import { Words } from '@/ui/Words';
import { useIsPlus } from './access';
import { openPrivacy, openTerms } from './legal';
import { PlanOption } from './PlanOption';
import { sayPlan } from './sayPlan';
import { useCheckout } from './useCheckout';
import { usePlans } from './usePlans';

const PET_SIZE = 100;
const points = [
  '✓ Any of the 19 blocks, and your own',
  '✓ A reminder and history for each one',
  '✓ The weekly review of your whole day',
];

/** What Plus opens and costs. Staying with one free block is always there too. */
export const PlusScreen = () => {
  const navigation = useAppNavigation();
  const isPlus = useIsPlus();
  const first = useDay((state) => getBlocks(state).at(0));
  const { plans, retry, status } = usePlans();
  const { buy, isBusy, problem, restore } = useCheckout();
  const [pickedId, setPickedId] = useState<string>();
  const picked = plans.find(({ id }) => id === pickedId) ?? plans.at(0);

  const leave = useCallback(() => {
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
      footer={
        <View gap={4}>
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
          {picked?.trialDays === undefined ? null : (
            <Words
              align="center"
              color="mutedForeground"
              title="We can remind you two days before the free time ends. Cancel any time in the store."
              variant="note"
            />
          )}
          <View
            flexDirection="row"
            flexWrap="wrap"
            justifyContent="center"
          >
            <BigButton
              disabled={isBusy}
              label="Restore"
              onPress={bringBack}
              small
              tone="quiet"
            />
            <BigButton
              label="Terms"
              onPress={openTerms}
              small
              tone="quiet"
            />
            <BigButton
              label="Privacy"
              onPress={openPrivacy}
              small
              tone="quiet"
            />
          </View>
        </View>
      }
      header={
        <PetHeader
          fallback="Your whole day"
          mood="happy"
          note="One block is free for as long as you like. Plus opens the rest of your day."
          size={PET_SIZE}
          title="Open your whole day"
        />
      }
    >
      <View gap={2}>
        {points.map((point) => (
          <Words
            key={point}
            title={point}
          />
        ))}
      </View>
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
    </Page>
  );
};
