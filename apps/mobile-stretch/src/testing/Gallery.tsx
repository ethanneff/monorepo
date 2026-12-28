import { type ScreenProperties } from '@/navigation/routes';
import { ExampleChallenge } from './ExampleChallenge';
import { ExampleReward } from './ExampleReward';
import { ExampleStep } from './ExampleStep';
import { GalleryParts } from './GalleryParts';

const examples = {
  all: GalleryParts,
  challenge: ExampleChallenge,
  reward: ExampleReward,
  step: ExampleStep,
};

/** Every part and state of the kit, or one example screen. */
export const GalleryScreen = ({ route }: ScreenProperties<'Gallery'>) => {
  const Example = examples[route.params?.example ?? 'all'];

  return <Example />;
};
