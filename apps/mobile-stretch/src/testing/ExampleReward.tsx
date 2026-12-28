import { Row } from '@shared/components';
import { ActionButton } from '@/ui/ActionButton';
import { GradientCard } from '@/ui/GradientCard';
import { Page } from '@/ui/Page';
import { RingMeter } from '@/ui/RingMeter';
import { Stat } from '@/ui/Stat';

const noop = () => undefined;

/** The moment after a challenge. */
export const ExampleReward = () => (
  <Page
    footer={
      <ActionButton
        onPress={noop}
        title="Save this day"
      />
    }
    title="That day just got wider"
  >
    <GradientCard
      fills
      hasRings
      justifyContent="center"
    >
      <RingMeter
        isOnGradient
        newDays={5}
        previous={58}
        value={72}
      />
    </GradientCard>
    <Row>
      <Stat
        label="days in a row"
        value={25}
      />
      <Stat
        label="points today"
        value="+20"
      />
      <Stat
        label="your level"
        value={4}
      />
    </Row>
  </Page>
);
