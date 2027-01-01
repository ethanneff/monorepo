import { Row, View } from '@shared/components';
import { spacing } from '@shared/utils';
import { useCallback, useState } from 'react';
import { type Rating } from '@/types';
import { ActionButton } from '@/ui/ActionButton';
import { categories } from '@/ui/categories';
import { ChallengeCard } from '@/ui/ChallengeCard';
import { confirm } from '@/ui/confirm';
import { EmptyState } from '@/ui/EmptyState';
import { Field } from '@/ui/Field';
import { GradientCard } from '@/ui/GradientCard';
import { icons } from '@/ui/icons';
import { ListRow } from '@/ui/ListRow';
import { MemoryRow } from '@/ui/MemoryRow';
import { Notice } from '@/ui/Notice';
import { OptionTile } from '@/ui/OptionTile';
import { Page } from '@/ui/Page';
import { PlusRow } from '@/ui/PlusRow';
import { RatingScale } from '@/ui/RatingScale';
import { RingMeter } from '@/ui/RingMeter';
import { SectionTitle } from '@/ui/SectionTitle';
import { Stat } from '@/ui/Stat';
import { StepRings } from '@/ui/StepRings';
import { Words } from '@/ui/Words';
import { ExampleOptions } from './ExampleOptions';
import { GallerySection } from './GallerySection';
import { pictures } from './pictures';
import { challenges } from './samples';

const noop = () => undefined;

const askAboutDeleting = () => {
  void confirm({
    action: 'Delete',
    detail:
      'Its note and photo are deleted for good, and the day no longer counts.',
    isDestructive: true,
    keep: 'Keep memory',
    title: 'Delete this memory?',
  });
};

/** Every part and state of the kit. */
export const GalleryParts = () => {
  const [rating, setRating] = useState<Rating>();
  const [isOn, setIsOn] = useState(true);

  const handleSwitch = useCallback(() => {
    setIsOn((was) => !was);
  }, []);

  return (
    <Page
      footer={
        <ActionButton
          onPress={noop}
          title="Save this day"
        />
      }
      lead="Every part and state in the kit."
      title="The page kit"
    >
      <GallerySection title="Challenge">
        {challenges.map((challenge) => (
          <ChallengeCard
            category={challenge.category}
            key={challenge.category}
            minutes={challenge.minutes}
            text={challenge.text}
          />
        ))}
        <ChallengeCard
          category="social"
          isOpen={false}
          minutes={1}
          text="Nobody can read this yet."
        />
      </GallerySection>
      <GallerySection title="Steps">
        {[1, 4, 7].map((step) => (
          <StepRings
            count={7}
            key={step}
            step={step}
          />
        ))}
      </GallerySection>
      <GallerySection title="Bright surface">
        <GradientCard>
          <Words
            isOnGradient
            size="title"
            title="30 Days of Courage"
          />
          <Words
            isOnGradient
            title="December 27 to January 25"
          />
        </GradientCard>
      </GallerySection>
      <GallerySection title="Meter">
        <RingMeter
          newDays={5}
          value={72}
        />
        <RingMeter
          newDays={0}
          size="small"
        />
        <RingMeter
          newDays={3}
          size="small"
          value={46}
        />
      </GallerySection>
      <GallerySection title="Did today feel longer?">
        <RatingScale
          accessibilityLabel="Did today feel longer?"
          high="Much longer"
          low="It flew by"
          onChange={setRating}
          value={rating}
        />
        <RatingScale
          accessibilityLabel="How fast did last week go by?"
          high="Slowly, with lots in it"
          low="In a blur"
          onChange={setRating}
          value={4}
        />
      </GallerySection>
      <GallerySection title="Stats">
        <Row>
          <Stat
            label="days in a row"
            value={25}
          />
          <Stat
            label="memories"
            value={296}
          />
          <Stat
            label="rest days left"
            value={2}
          />
        </Row>
      </GallerySection>
      <GallerySection title="Options">
        <ExampleOptions />
        {(['creative', 'mindful'] as const).map((category) => (
          <OptionTile
            checked={category === 'creative'}
            icon={categories[category].icon}
            iconColor={categories[category].color}
            key={category}
            onPress={noop}
            role="checkbox"
            title={categories[category].title}
          />
        ))}
      </GallerySection>
      <View paddingTop={spacing.$16}>
        <SectionTitle
          action={{ onPress: noop, title: 'See all' }}
          title="Memories"
        />
        <MemoryRow
          category="creative"
          challenge="Draw your street from memory."
          day="2026-12-22"
          note="I forgot the blue door I walk past every day."
          onPress={noop}
          photoUri={`data:image/jpeg;base64,${pictures[0]}`}
        />
        <MemoryRow
          category="mindful"
          challenge="Return to a place in town you have not entered for over a year, and spot three changes."
          day="2025-11-03"
          onPress={noop}
        />
      </View>
      <View paddingTop={spacing.$16}>
        <SectionTitle title="Rows" />
        <ListRow
          icon={icons.reminder}
          onPress={noop}
          title="Reminder"
          value="9:00 AM"
        />
        <ListRow
          detail="Counts of what is used, never what you write"
          icon={icons.statistics}
          isOn={isOn}
          onPress={handleSwitch}
          title="Usage statistics"
        />
        <ListRow
          icon={icons.delete}
          isDestructive
          onPress={noop}
          title="Delete account"
        />
        <ListRow
          title="Version"
          value="1.0.0"
        />
      </View>
      <GallerySection title="Actions">
        <ActionButton
          loading
          onPress={noop}
          title="Save this day"
        />
        <ActionButton
          disabled
          onPress={noop}
          title="Continue"
        />
        <ActionButton
          kind="quiet"
          onPress={noop}
          title="Not now"
        />
        <ActionButton
          kind="choice"
          onPress={askAboutDeleting}
          title="Ask me something"
        />
      </GallerySection>
      <GallerySection title="Oddquest+">
        <PlusRow
          detail="Up to three more a day, when you have the time"
          icon={icons.extras}
          onPress={noop}
          title="Extra challenges"
        />
        <PlusRow
          detail="30 days that build on each other"
          icon={icons.journeys}
          onPress={noop}
          title="Journeys"
        />
      </GallerySection>
      <GallerySection title="Notices">
        <Notice text="Photos stay on this phone. Notes are backed up." />
        <Notice
          text="You’re offline. Everything here still works."
          tone="offline"
        />
        <Notice
          action={{ onPress: noop, title: 'Try again' }}
          text="That didn’t save. Check that your phone has space."
          tone="error"
        />
      </GallerySection>
      <GallerySection title="Nothing yet">
        <EmptyState
          action={{ onPress: noop, title: 'Show me today’s' }}
          detail="Finish a challenge and the day is kept here."
          icon={icons.memories}
          title="No memories yet"
        />
      </GallerySection>
      <GallerySection title="Typing">
        <Field
          kind="note"
          label="A note"
          onChange={noop}
          placeholder="What do you want to remember?"
        />
        <Field
          kind="search"
          label="Search"
          onChange={noop}
          placeholder="A word, a place, a month"
        />
        <Field
          error="That doesn’t look like an email address."
          keyboardType="email-address"
          label="Email address"
          onChange={noop}
          placeholder="you@example.com"
        />
      </GallerySection>
    </Page>
  );
};
