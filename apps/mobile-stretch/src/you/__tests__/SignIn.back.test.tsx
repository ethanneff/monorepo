import {
  afterAll,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';
import {
  createNavigationContainerRef,
  createStaticNavigation,
} from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { syncNow } from '@/data/sync';
import { enter, get, takeNewPhone } from '@/data/testing';
import { type Routes } from '@/navigation/routes';
import { services, supabase } from '@/testing/accountServices';
import { clearBackend, CODE } from '@/testing/backend';
import { standIn } from '@/testing/purchases';
import { SignInScreen } from '../SignIn';
import { settle } from '../testing';

jest.mock('../../services', () =>
  jest.requireActual('@/testing/accountServices'),
);
jest.mock('../../data/client', () =>
  jest.requireActual('@/testing/accountServices'),
);

const Blank = () => null;

/** Signs in on a phone where Oddquest was just installed. */
const signInFromWelcome = async () => {
  const Navigation = createStaticNavigation(
    createNativeStackNavigator({
      screens: { SignIn: SignInScreen, Tabs: Blank, Welcome: Blank },
    }),
  );
  const navigation = createNavigationContainerRef<Routes>();

  await render(
    <Navigation
      initialState={{
        index: 1,
        routes: [{ name: 'Welcome' }, { name: 'SignIn' }],
      }}
      ref={navigation}
    />,
  );
  await fireEvent.changeText(
    screen.getByLabelText('Email address'),
    'ann@example.com',
  );
  await fireEvent.press(
    screen.getByRole('button', { name: 'Email me a code' }),
  );
  await fireEvent.changeText(await screen.findByLabelText('Code'), CODE);

  return {
    getPath: () => navigation.getState().routes.map(({ name }) => name),
    goBack: async () => {
      await act(() => {
        navigation.goBack();
      });
      await settle();
    },
  };
};

describe('back after signing in on a new phone', () => {
  beforeEach(async () => {
    clearBackend();
    standIn.set('free');
    await syncNow();
    jest
      .spyOn(services.reminders, 'getPermission')
      .mockResolvedValue('unasked');
  });

  afterAll(async () => {
    await supabase.auth.stopAutoRefresh();
  });

  it('goes to Today once their days are here, never to the first visit', async () => {
    get().actions.finishOnboarding();
    get().actions.setReminder({ hour: 19, minute: 0 });
    await enter('ann@example.com');
    await takeNewPhone();

    const { getPath, goBack } = await signInFromWelcome();

    await screen.findByText('Your days are back');
    await goBack();

    expect(getPath()).toStrictEqual(['Tabs']);
  });

  it('goes there too for someone who went back while signing in', async () => {
    get().actions.finishOnboarding();
    get().actions.setReminder({ hour: 19, minute: 0 });
    await enter('ann@example.com');
    await takeNewPhone();

    const { verifyCode } = services.auth;
    const waiting = Promise.withResolvers<undefined>();

    jest
      .spyOn(services.auth, 'verifyCode')
      .mockImplementationOnce(async (email, code) => {
        await waiting.promise;

        return verifyCode(email, code);
      });

    const { getPath, goBack } = await signInFromWelcome();

    await goBack();

    expect(getPath()).toStrictEqual(['Welcome']);

    waiting.resolve(undefined);
    await settle();

    expect(getPath()).toStrictEqual(['Tabs']);
  });

  it('still leads to the first visit for someone with no days yet', async () => {
    await takeNewPhone();

    const { getPath, goBack } = await signInFromWelcome();

    await screen.findByText(/Nothing is saved in this account yet/u);
    await goBack();

    expect(getPath()).toStrictEqual(['Welcome']);
  });
});
