import { InsightsScreen } from '@/insights/Insights';
import { MemoryScreen } from '@/memories/Memory';
import { SearchScreen } from '@/memories/Search';
import { RecapScreen } from '@/recap/Recap';

export const memoriesScreens = {
  Insights: { options: { title: 'Insights' }, screen: InsightsScreen },
  Memory: { options: { title: 'Memory' }, screen: MemoryScreen },
  Recap: { options: { title: 'Your week' }, screen: RecapScreen },
  Search: { options: { title: 'Search' }, screen: SearchScreen },
};
