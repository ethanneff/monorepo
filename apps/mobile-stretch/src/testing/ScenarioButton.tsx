import { Button } from '@shared/components';
import { useCallback } from 'react';
import { useAppNavigation } from '@/navigation/routes';
import { getLinkState } from './links';
import { showProblem } from './showProblem';

type Properties = {
  /** What follows `stretch://test/` in the link that does the same. */
  readonly link: string;
  readonly title: string;
};

export const ScenarioButton = ({ link, title }: Properties) => {
  const navigation = useAppNavigation();

  const handlePress = useCallback(async () => {
    try {
      const state = await getLinkState(`stretch://test/${link}`);

      if (state) {
        navigation.reset(state as Parameters<typeof navigation.reset>[0]);
      }
    } catch (error) {
      showProblem(error);
    }
  }, [link, navigation]);

  return (
    <Button
      onPress={handlePress}
      title={title}
      variant="outline"
    />
  );
};
