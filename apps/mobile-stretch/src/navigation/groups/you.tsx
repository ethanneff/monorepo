import { AccountScreen } from '@/you/Account';
import { AppearanceScreen } from '@/you/Appearance';
import { ChoicesScreen } from '@/you/Choices';
import { DeleteAccountScreen } from '@/you/DeleteAccount';
import { ExportScreen } from '@/you/Export';
import { ReminderScreen } from '@/you/Reminder';
import { SignInScreen } from '@/you/SignIn';

export const youScreens = {
  Account: { options: { title: 'Account' }, screen: AccountScreen },
  Appearance: { options: { title: 'Appearance' }, screen: AppearanceScreen },
  Choices: { options: { title: 'Your choices' }, screen: ChoicesScreen },
  DeleteAccount: {
    options: { title: 'Delete account' },
    screen: DeleteAccountScreen,
  },
  Export: { options: { title: 'Export' }, screen: ExportScreen },
  Reminder: { options: { title: 'Reminder' }, screen: ReminderScreen },
  SignIn: { options: { title: 'Sign in' }, screen: SignInScreen },
};
