import { ChallengeScreen } from '@/today/Challenge';
import { ReflectScreen } from '@/today/Reflect';
import { RewardScreen } from '@/today/Reward';

export const todayScreens = {
  Challenge: {
    options: { title: 'Challenge' },
    screen: ChallengeScreen,
  },
  Reflect: { options: { title: 'Reflect' }, screen: ReflectScreen },
  Reward: { options: { headerShown: false }, screen: RewardScreen },
};
