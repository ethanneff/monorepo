import { Button, Input, ScrollView, Text, View } from '@shared/components';
import { spacing } from '@shared/utils';
import { useCallback, useState } from 'react';
import { type Services } from '../types';

type Action = {
  run: () => unknown;
  title: string;
};

type CheckNames = {
  email: 'welcome';
  entitlement: 'premium';
  event: 'services_checked';
};

type Properties = { readonly services: Services<CheckNames> };

const noop = () => undefined;

const REMINDER_ID = 'services-check';
const REMINDER_ONCE_ID = `${REMINDER_ID}-once`;
const REMINDER_DELAY = 2 * 60 * 1000;

const describe = (value: unknown) => {
  if (value === undefined) return 'done';
  return typeof value === 'string' ? value : JSON.stringify(value);
};

const toMessage = (error: unknown) =>
  error instanceof Error ? error.message : String(error);

const createActions = (
  {
    analytics,
    auth,
    email,
    errors,
    purchases,
    push,
    reminders,
    updates,
  }: Services<CheckNames>,
  form: { code: string; email: string },
): Action[] => [
  {
    run: () => {
      analytics.track('services_checked', { test: true });
    },
    title: 'Send event',
  },
  {
    run: () => {
      errors.capture(new Error('Services check'), { test: true });
    },
    title: 'Send error',
  },
  { run: errors.testCrash, title: 'Crash app' },
  { run: () => auth.sendCode(form.email), title: 'Send code' },
  { run: () => auth.verifyCode(form.email, form.code), title: 'Verify code' },
  { run: auth.signOut, title: 'Sign out' },
  { run: () => purchases.hasAccess('premium'), title: 'Check premium' },
  {
    run: () => purchases.getSubscription('premium'),
    title: 'Show subscription',
  },
  { run: purchases.manage, title: 'Manage subscription' },
  { run: purchases.getPackages, title: 'List packages' },
  {
    run: async () => {
      const packages = await purchases.getPackages();
      const first = packages.at(0);
      return first ? purchases.purchase(first.id) : 'no packages';
    },
    title: 'Buy first package',
  },
  { run: purchases.restore, title: 'Restore purchases' },
  { run: updates.check, title: 'Check for update' },
  { run: updates.apply, title: 'Apply update' },
  { run: push.register, title: 'Turn on notifications' },
  { run: () => email.send('welcome'), title: 'Send welcome email' },
  {
    run: () => {
      const time = new Date(Date.now() + REMINDER_DELAY);
      return reminders.setDaily({
        body: 'The reminder works.',
        hour: time.getHours(),
        id: REMINDER_ID,
        minute: time.getMinutes(),
        title: 'Services check',
      });
    },
    title: 'Remind me in 2 minutes',
  },
  {
    run: () =>
      reminders.setOnce({
        at: Date.now() + REMINDER_DELAY,
        body: 'The dated reminder works.',
        id: REMINDER_ONCE_ID,
        title: 'Services check',
      }),
    title: 'Remind me once in 2 minutes',
  },
  { run: reminders.getPermission, title: 'Check reminder permission' },
  { run: () => reminders.cancelAll(REMINDER_ID), title: 'Cancel reminders' },
];

/** One button per service, to prove an app's keys and native setup work. */
export const ServicesCheck = ({ services }: Properties) => {
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);
  const [message, setMessage] = useState('Nothing checked yet');

  const handleAction = useCallback(
    ({ run, title }: Action) =>
      async () => {
        setMessage(`${title}: working`);
        try {
          setMessage(`${title}: ${describe(await run())}`);
        } catch (error) {
          setMessage(`${title}: ${toMessage(error)}`);
        }
      },
    [],
  );

  const handleDelete = useCallback(async () => {
    if (!isDeleting) {
      setIsDeleting(true);
      return;
    }
    setIsDeleting(false);
    await handleAction({
      run: services.auth.deleteAccount,
      title: 'Delete account',
    })();
  }, [handleAction, isDeleting, services]);

  return (
    <View
      flex={1}
      gap={spacing.$16}
      padding={spacing.$16}
    >
      <Text
        selectable
        title={message}
      />
      <ScrollView contentContainerStyle={{ gap: spacing.$8 }}>
        <Input
          autoCapitalize="none"
          autoComplete="email"
          autoCorrect={false}
          defaultValue=""
          editable
          keyboardType="email-address"
          onChangeText={setEmail}
          onSubmitEditing={noop}
          placeholder="Email"
          returnKeyType="done"
          submitBehavior="blurAndSubmit"
          textContentType="emailAddress"
        />
        <Input
          autoCapitalize="none"
          autoComplete="one-time-code"
          autoCorrect={false}
          defaultValue=""
          editable
          keyboardType="number-pad"
          onChangeText={setCode}
          onSubmitEditing={noop}
          placeholder="Code"
          returnKeyType="done"
          submitBehavior="blurAndSubmit"
          textContentType="oneTimeCode"
        />
        {createActions(services, { code, email }).map((action) => (
          <Button
            key={action.title}
            onPress={handleAction(action)}
            title={action.title}
            variant="outline"
          />
        ))}
        <Button
          onPress={handleDelete}
          title={isDeleting ? 'Really delete my account' : 'Delete account'}
          variant="destructive"
        />
      </ScrollView>
    </View>
  );
};
