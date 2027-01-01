import { type IconName } from '@shared/components';
import { type useStore } from '@shared/store';
import { icons } from '@/ui/icons';

export type Preference = ReturnType<
  typeof useStore.getState
>['application']['themePreference'];

export const themes: { icon: IconName; id: Preference; title: string }[] = [
  { icon: icons.phone, id: 'system', title: 'Same as phone' },
  { icon: icons.light, id: 'light', title: 'Light' },
  { icon: icons.dark, id: 'dark', title: 'Dark' },
];
