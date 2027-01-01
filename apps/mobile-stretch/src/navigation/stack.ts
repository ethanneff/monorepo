import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { legalScreens } from './groups/legal';
import { memoriesScreens } from './groups/memories';
import { onboardingScreens } from './groups/onboarding';
import { plusScreens } from './groups/plus';
import { tabScreens } from './groups/tabs';
import { todayScreens } from './groups/today';
import { youScreens } from './groups/you';
import { testTools } from './testTools';

/** Every screen. `RootStack` says how they look. */
export const stack = createNativeStackNavigator({
  screens: {
    ...onboardingScreens,
    ...tabScreens,
    ...todayScreens,
    ...memoriesScreens,
    ...plusScreens,
    ...youScreens,
    ...legalScreens,
    ...testTools?.screens,
  },
});
