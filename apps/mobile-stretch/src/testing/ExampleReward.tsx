import { Gradient, Row } from '@shared/components';
import { spacing } from '@shared/utils';
import { gradients } from '@/theme';
import { ActionButton } from '@/ui/ActionButton';
import { OpeningRings } from '@/ui/OpeningRings';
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
    <Gradient
      borderCurve="continuous"
      borderRadius={28}
      flexGrow={1}
      justifyContent="center"
      overflow="hidden"
      padding={spacing.$24}
      stops={gradients.dusk}
    >
      <RingMeter
        isOnGradient
        previous={58}
        value={72}
      />
      <OpeningRings />
    </Gradient>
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
