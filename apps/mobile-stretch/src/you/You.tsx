import { View } from '@shared/components';
import { useStore } from '@shared/store';
import { spacing } from '@shared/utils';
import { useCallback } from 'react';
import { useAccount } from '@/data/status';
import {
  type Routes,
  type TabRoutes,
  useAppNavigation,
} from '@/navigation/routes';
import { testTools } from '@/navigation/testTools';
import { usePermission } from '@/permission';
import { formatTime } from '@/reminders/formatTime';
import { useStretch } from '@/store/store';
import { icons } from '@/ui/icons';
import { ListRow } from '@/ui/ListRow';
import { Page } from '@/ui/Page';
import { SectionTitle } from '@/ui/SectionTitle';
import { Words } from '@/ui/Words';
import { PlanSection } from './PlanSection';
import { Progress } from './Progress';
import { themes } from './themes';

const accountRows = {
  ended: {
    detail: 'You were signed out, so new days aren’t backed up',
    title: 'Sign in again',
  },
  signedIn: { detail: undefined, title: 'Account' },
  signedOut: {
    detail: 'Back up your days and see them on your next phone',
    title: 'Sign in',
  },
};

const REPORTS = 'If it breaks, it sends a report that doesn’t say who you are.';

const handleStatistics = () => {
  const { actions, settings } = useStretch.getState();

  actions.setStatistics(!settings.statistics);
};

type Properties = {
  readonly route?: { readonly params?: NonNullable<TabRoutes['You']> };
};

export const YouScreen = ({ route }: Properties) => {
  const navigation = useAppNavigation();
  const { email, state } = useAccount();
  const { permission } = usePermission();
  const preference = useStore(({ application }) => application.themePreference);
  const reminder = useStretch((stretch) => stretch.reminder);
  const statistics = useStretch(({ settings }) => settings.statistics === true);
  const isReminding = reminder && permission !== 'denied';

  const open = useCallback(
    (
      name:
        | 'Account'
        | 'Appearance'
        | 'Choices'
        | 'DeleteAccount'
        | 'Export'
        | 'Reminder'
        | 'SignIn',
    ) =>
      () => {
        navigation.navigate(name);
      },
    [navigation],
  );

  const openLegal = useCallback(
    (page: Routes['Legal']['page']) => () => {
      navigation.navigate('Legal', { page });
    },
    [navigation],
  );

  const account = accountRows[state];

  return (
    <Page title="You">
      <Progress />
      <PlanSection isNew={route?.params?.section === 'plan'} />
      <View gap={spacing.$4}>
        <SectionTitle title="Your challenges" />
        <ListRow
          detail="Interests, comfort, easier versions, and what to leave out"
          icon={icons.choices}
          onPress={open('Choices')}
          title="Choices"
        />
        <ListRow
          icon={icons.reminder}
          onPress={open('Reminder')}
          title="Daily reminder"
          value={isReminding ? formatTime(reminder) : 'Off'}
        />
      </View>
      <View gap={spacing.$4}>
        <SectionTitle title="App" />
        <ListRow
          icon={icons.appearance}
          onPress={open('Appearance')}
          title="Appearance"
          value={themes.find(({ id }) => id === preference)?.title}
        />
        <ListRow
          icon={icons.statistics}
          isOn={statistics}
          onPress={handleStatistics}
          title="Usage statistics"
        />
        <Words
          size="detail"
          title={
            statistics
              ? `We count things like finished challenges and viewed offers, to make Stretch better. We never count what you write, your photos, or how your days felt. If you leave Stretch+, we count the reason you pick.`
              : `We don’t count what you do in Stretch. ${REPORTS}`
          }
        />
      </View>
      <View gap={spacing.$4}>
        <SectionTitle title="Account and data" />
        <ListRow
          detail={state === 'signedIn' ? email : account.detail}
          icon={icons.account}
          onPress={open(state === 'signedIn' ? 'Account' : 'SignIn')}
          title={account.title}
        />
        <ListRow
          detail="Your notes, photos, and progress in one folder"
          icon={icons.export}
          onPress={open('Export')}
          title="Export"
        />
        <ListRow
          icon={icons.delete}
          isDestructive
          onPress={open('DeleteAccount')}
          title={state === 'signedOut' ? 'Delete everything' : 'Delete account'}
        />
      </View>
      <View gap={spacing.$4}>
        <SectionTitle title="About" />
        <ListRow
          icon={icons.terms}
          onPress={openLegal('terms')}
          title="Terms"
        />
        <ListRow
          icon={icons.privacy}
          onPress={openLegal('privacy')}
          title="Privacy policy"
        />
      </View>
      {testTools ? <testTools.OpenButton /> : null}
    </Page>
  );
};
