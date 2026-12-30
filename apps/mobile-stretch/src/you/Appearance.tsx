import { View } from '@shared/components';
import { useStore } from '@shared/store';
import { spacing } from '@shared/utils';
import { OptionTile } from '@/ui/OptionTile';
import { Page } from '@/ui/Page';
import { type Preference, themes } from './themes';

const TITLE = 'How should Oddquest look?';

const handlePick = (id: Preference) => () => {
  useStore.getState().application.actions.setThemePreference(id);
};

export const AppearanceScreen = () => {
  const preference = useStore(({ application }) => application.themePreference);

  return (
    <Page title={TITLE}>
      <View
        accessibilityLabel={TITLE}
        accessibilityRole="radiogroup"
        gap={spacing.$12}
      >
        {themes.map(({ icon, id, title }) => (
          <OptionTile
            checked={id === preference}
            icon={icon}
            key={id}
            onPress={handlePick(id)}
            role="radio"
            title={title}
          />
        ))}
      </View>
    </Page>
  );
};
