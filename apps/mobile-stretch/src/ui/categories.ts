import { type IconName } from '@shared/components';
import { type ColorName } from '@shared/utils';
import { type Category } from '@/types';

/** How each category looks and what it is called, everywhere. */
export const categories: Record<
  Category,
  { color: ColorName; icon: IconName; title: string }
> = {
  adventurous: {
    color: 'chart1',
    icon: 'compass-outline',
    title: 'Adventurous',
  },
  creative: { color: 'chart2', icon: 'brush-variant', title: 'Creative' },
  mindful: { color: 'chart5', icon: 'leaf', title: 'Mindful' },
  reflective: {
    color: 'chart3',
    icon: 'thought-bubble-outline',
    title: 'Reflective',
  },
  social: { color: 'chart4', icon: 'account-group-outline', title: 'Social' },
};
