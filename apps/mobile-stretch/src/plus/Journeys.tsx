import { View } from '@shared/components';
import { spacing } from '@shared/utils';
import { Fragment, useCallback, useState } from 'react';
import { useAccess } from '@/access';
import { getJourney, journeys } from '@/challenges/journeys';
import { now } from '@/clock';
import { getDay } from '@/rules/days';
import { useStretch } from '@/store/store';
import { Announcement } from '@/ui/Announcement';
import { Notice } from '@/ui/Notice';
import { OptionTile } from '@/ui/OptionTile';
import { Page } from '@/ui/Page';
import { SectionTitle } from '@/ui/SectionTitle';
import { Words } from '@/ui/Words';
import { FactList } from './FactList';
import { getJourneyView } from './getJourneyView';
import { Hero } from './Hero';
import { JourneyAction } from './JourneyAction';
import { getJourneyCopy } from './journeyCopy';
import { JourneyDays } from './JourneyDays';

export const JourneysScreen = () => {
  const { isPlus } = useAccess();
  const state = useStretch();
  const current = state.journey?.id;
  const [picked, setPicked] = useState(current ?? journeys[0].id);
  const today = getDay(now());
  const chosen = getJourney(picked) ?? journeys[0];
  const view = getJourneyView(state, { id: chosen.id, isPlus, today });
  const { done, length, status } = view;
  const isCurrent = status === 'active' || status === 'paused';
  const other =
    current === undefined || isCurrent ? undefined : getJourney(current)?.title;
  const { action, facts, warning } = getJourneyCopy(view, { isPlus, other });

  const choose = useCallback(
    (id: string) => () => {
      setPicked(id);
    },
    [],
  );

  return (
    <Page
      footer={
        <Fragment>
          {warning === undefined ? null : (
            <View paddingBottom={spacing.$8}>
              <Announcement text={warning} />
              <Notice text={warning} />
            </View>
          )}
          <JourneyAction
            id={chosen.id}
            isPlus={isPlus}
            status={status}
            title={action}
          />
        </Fragment>
      }
    >
      <Hero
        lead={chosen.text}
        title={chosen.title}
      />
      <View
        accessibilityLabel="Journeys"
        accessibilityRole="radiogroup"
        gap={spacing.$12}
      >
        {journeys.map(({ id, title }) => (
          <OptionTile
            checked={id === chosen.id}
            detail={id === current ? 'Under way' : undefined}
            key={id}
            onPress={choose(id)}
            role="radio"
            title={title}
          />
        ))}
      </View>
      <View gap={spacing.$16}>
        <SectionTitle title={isCurrent ? 'Your days' : 'How it goes'} />
        {isCurrent ? (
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
