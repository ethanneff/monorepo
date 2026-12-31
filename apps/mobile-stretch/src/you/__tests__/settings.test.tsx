import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';
import { useStore } from '@shared/store';
import { cleanup, fireEvent, screen } from '@testing-library/react-native';
import { AccessibilityInfo, Appearance } from 'react-native';
import { refreshReminders } from '@/reminders';
import { services } from '@/services';
import { useStretch } from '@/store/store';
import { runScenario } from '@/testing/scenarios';
import { setTextSize } from '@/ui/testing';
import { AppearanceScreen } from '../Appearance';
import { ChoicesScreen } from '../Choices';
import { ReminderScreen } from '../Reminder';
import { settle, show } from '../testing';

const get = () => useStretch.getState();

const press = async (role: string, name: RegExp | string) => {
  await fireEvent.press(screen.getByRole(role, { name }));
};

describe('settings', () => {
  beforeEach(async () => {
    setTextSize(1);
    await runScenario('day30');
    await refreshReminders();
  });

  afterEach(async () => {
    await cleanup();
    jest.restoreAllMocks();
  });

  it('changes the look, or follows the phone', async () => {
    await show(<AppearanceScreen />);
    await press('radio', 'Dark');

    expect(useStore.getState().application).toMatchObject({
      theme: 'dark',
      themePreference: 'dark',
    });

    jest.spyOn(Appearance, 'getColorScheme').mockReturnValue('light');
    await press('radio', 'Same as phone');

    expect(useStore.getState().application.themePreference).toBe('system');
  });

  it('changes interests, comfort, and what to leave out', async () => {
    await show(<ChoicesScreen />);
    await press('checkbox', 'Reflective');
    await press('checkbox', 'Social');
    await press('radio', /^Bold/u);
    await press('checkbox', 'Going out');

    expect(get().choices).toStrictEqual({
      comfort: 3,
      exclusions: ['goingOut'],
      interests: ['creative', 'mindful', 'reflective'],
    });
  });

  it('learns what someone’s days have, and what suits them', async () => {
    await show(<ChoicesScreen />);
    await press('checkbox', 'Needing someone else');
    await press('checkbox', /^I work with others/u);
    await press('checkbox', /^I’m up early/u);

    expect(get().choices).toMatchObject({
      exclusions: ['company'],
      hasJob: true,
      isEarly: true,
    });

    await press('checkbox', /^I work with others/u);

    expect(get().choices.hasJob).toBe(false);
  });

  it('asks what to make easier, one thing at a time', async () => {
    await show(<ChoicesScreen />);
    await press('checkbox', /^Seeing/u);
    await press('checkbox', /^Moving/u);

    expect(get().choices.hard).toStrictEqual(['seeing', 'moving']);
    expect(
      screen
        .getAllByRole('checkbox', { checked: true })
        .map(({ props }) => String(props.accessibilityLabel).split(',', 1)[0]),
    ).toStrictEqual(expect.arrayContaining(['Seeing', 'Moving']));

    await press('checkbox', /^Seeing/u);

    expect(get().choices.hard).toStrictEqual(['moving']);
  });

  it('brings the time back for someone who turned the reminder off', async () => {
    get().actions.setReminder({ hour: 19, minute: 0 });
    await show(<ReminderScreen />);
    await press('switch', 'Remind me every day');
    await cleanup();
    await show(<ReminderScreen />);
    await press('switch', 'Remind me every day');

    expect(get().reminder).toStrictEqual({ hour: 19, minute: 0 });
  });

  it('turns the reminder off, on, and to another time', async () => {
    await show(<ReminderScreen />);
    await press('switch', 'Remind me every day');

    expect(get().reminder).toBeUndefined();

    await press('switch', 'Remind me every day');

    expect(get().reminder).toStrictEqual({ hour: 9, minute: 0 });

    await press('button', 'Half an hour later');

    expect(get().reminder).toStrictEqual({ hour: 9, minute: 30 });
  });

  it('says how to allow a reminder the phone blocks', async () => {
    jest.spyOn(services.reminders, 'getPermission').mockResolvedValue('denied');
    await show(<ReminderScreen />);

    await expect(
      screen.findByRole('button', { name: 'Open settings' }),
    ).resolves.toBeTruthy();
    expect(
      screen.getByRole('switch', { name: 'Remind me every day' }),
    ).not.toBeChecked();
  });

  it('says why it is blocked only after a tap, not over the title', async () => {
    const announce = jest.spyOn(AccessibilityInfo, 'announceForAccessibility');

    jest.spyOn(services.reminders, 'getPermission').mockResolvedValue('denied');
    await show(<ReminderScreen />);

    expect(announce).not.toHaveBeenCalled();

    await press('switch', 'Remind me every day');
    await settle();

    expect(announce).toHaveBeenCalledWith(
      expect.stringMatching(/^Your phone is blocking/u),
    );
  });

  it('answers every try when the phone does not take the reminder', async () => {
    jest.spyOn(services.errors, 'capture').mockReturnValue();
    jest
      .spyOn(services.reminders, 'getPermission')
      .mockResolvedValue('granted');

    jest
      .spyOn(services.reminders, 'plan')
      .mockRejectedValue(new Error('Refused'));

    get().actions.setReminder(undefined);
    await show(<ReminderScreen />);
    await press('switch', 'Remind me every day');
    await settle();

    expect(screen.getByText(/^That didn’t work\./u)).toBeTruthy();

    await press('button', 'Try again');
    await settle();

    expect(screen.getByText(/^That didn’t work, after 2 tries/u)).toBeTruthy();
    expect(screen.queryByText(/hasn’t allowed/u)).toBeNull();
  });

  it('is off until this phone was asked, and asks it from here', async () => {
    const ask = jest.spyOn(services.reminders, 'getPermission');

    ask.mockResolvedValue('unasked');
    await show(<ReminderScreen />);

    expect(
      screen.getByRole('switch', { name: 'Remind me every day' }),
    ).not.toBeChecked();
    expect(
      screen.getByText(/hasn’t allowed Oddquest to remind you/u),
    ).toBeTruthy();

    ask.mockResolvedValue('granted');
    await press('button', 'Allow reminders');
    await settle();

    expect(
      screen.getByRole('switch', { name: 'Remind me every day' }),
    ).toBeChecked();
    expect(get().reminder).toStrictEqual({ hour: 9, minute: 0 });
  });
});
