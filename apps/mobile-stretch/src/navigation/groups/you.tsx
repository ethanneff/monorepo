import { AccountScreen } from '@/you/Account';
import { AppearanceScreen } from '@/you/Appearance';
import { ChoicesScreen } from '@/you/Choices';
import { DeleteAccountScreen } from '@/you/DeleteAccount';
import { ExportScreen } from '@/you/Export';
import { HelpScreen } from '@/you/Help';
import { ReminderScreen } from '@/you/Reminder';
import { SignInScreen } from '@/you/SignIn';
import { SignOutScreen } from '@/you/SignOut';

// The page has its own title. The bar is there for the back button.
const options = { headerBackTitle: 'Back', title: '' };

export const youScreens = {
  Account: { options, screen: AccountScreen },
  Appearance: { options, screen: AppearanceScreen },
  Choices: { options, screen: ChoicesScreen },
  DeleteAccount: {
    options,
    screen: DeleteAccountScreen,
  },
  Export: { options, screen: ExportScreen },
  Help: { options, screen: HelpScreen },
  Reminder: { options, screen: ReminderScreen },
  SignIn: { options, screen: SignInScreen },
  SignOut: { options, screen: SignOutScreen },
};
