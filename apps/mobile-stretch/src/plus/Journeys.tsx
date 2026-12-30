import { View } from '@shared/components';
import { spacing } from '@shared/utils';
import { Fragment, useCallback, useState } from 'react';
import { useAccess } from '@/access';
import { journeys } from '@/challenges/journeys';
import { now } from '@/clock';
import { getDay } from '@/rules/days';
import { useStretch } from '@/store/store';
import { OptionTile } from '@/ui/OptionTile';
import { Page } from '@/ui/Page';
import { SectionTitle } from '@/ui/SectionTitle';
import { Words } from '@/ui/Words';
import { FactList } from './FactList';
import { getJourneyView } from './getJourneyView';
import { getWaitingDay } from './getWaitingDay';
import { Hero } from './Hero';
import { JourneyAction } from './JourneyAction';
import { getJourneyCopy, getJourneyDetail } from './journeyCopy';
import { JourneyDays } from './JourneyDays';
import { JourneyStop } from './JourneyStop';

export const JourneysScreen = () => {
  const { isPlus } = useAccess();
  const state = useStretch();
  const current = state.journey?.id;
  const [picked, setPicked] = useState(current ?? journeys[0].id);
  const today = getDay(now());
  const views = journeys.map((journey) => ({
    journey,
    view: getJourneyView(state, { id: journey.id, isPlus, today }),
  }));
  const { journey: chosen, view } =
    views.find(({ journey }) => journey.id === picked) ?? views[0];
  const { done, isCurrent, length, status } = view;
  const underWay = views.find((item) => item.view.isCurrent);
  const other =
    underWay && !isCurrent
      ? { done: underWay.view.done, title: underWay.journey.title }
      : undefined;
  const { action, facts } = getJourneyCopy(view, {
    isPlus,
    other,
    waiting: status === 'paused' ? getWaitingDay(state) : undefined,
  });
  const isAlone = state.choices.exclusions.includes('company');
  const hasDays = isCurrent || done > 0;

  const choose = useCallback(
    (id: string) => () => {
      setPicked(id);
    },
    [],
  );

  return (
    <Page
      footer={
        <JourneyAction
          isPlus={isPlus}
          journey={chosen}
          other={other}
          status={status}
          title={action}
        />
      }
      second={
        status === 'active' ? (
          <JourneyStop
            done={done}
            isPlus={isPlus}
            journey={chosen}
          />
        ) : undefined
      }
    >
      <Hero
        lead={(isAlone ? chosen.alone?.text : undefined) ?? chosen.text}
        title={chosen.title}
      />
      <View
        accessibilityLabel="Journeys"
        accessibilityRole="radiogroup"
        gap={spacing.$12}
      >
        {views.map(({ journey: { id, title }, view: own }) => (
          <OptionTile
            checked={id === chosen.id}
            detail={getJourneyDetail(own, isPlus)}
            isPaid={own.status === 'locked' || own.status === 'paused'}
            key={id}
            onPress={choose(id)}
            role="radio"
            title={title}
          />
        ))}
      </View>
      <View gap={spacing.$16}>
        <SectionTitle title={hasDays ? 'Your days' : 'How it goes'} />
        {hasDays ? (
          <Fragment>
            <Words title={`${done} of ${length} days done`} />
            <JourneyDays
              done={done}
              length={length}
            />
          </Fragment>
        ) : null}
        <FactList facts={facts} />
      </View>
    </Page>
  );
};
