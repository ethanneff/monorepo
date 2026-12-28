import { type IconName } from '@shared/components';
import { type useStore } from '@shared/store';

export type Preference = ReturnType<
  typeof useStore.getState
>['application']['themePreference'];

export const themes: { icon: IconName; id: Preference; title: string }[] = [
  { icon: 'cellphone', id: 'system', title: 'Same as phone' },
  { icon: 'white-balance-sunny', id: 'light', title: 'Light' },
  { icon: 'weather-night', id: 'dark', title: 'Dark' },
];
