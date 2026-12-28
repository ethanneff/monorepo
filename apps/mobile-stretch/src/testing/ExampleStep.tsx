import { ActionButton } from '@/ui/ActionButton';
import { Page } from '@/ui/Page';
import { StepRings } from '@/ui/StepRings';
import { ExampleOptions } from './ExampleOptions';

const noop = () => undefined;

/** The comfort step of onboarding. */
export const ExampleStep = () => (
  <Page
    footer={
      <ActionButton
        onPress={noop}
        title="Continue"
      />
    }
    lead="You can change this whenever you like."
    progress={
      <StepRings
        count={7}
        step={3}
      />
    }
    title="How far should we stretch?"
  >
    <ExampleOptions />
  </Page>
);
