import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';
import { cleanup, fireEvent, screen } from '@testing-library/react-native';
import { Linking } from 'react-native';
import { fakeNavigation } from '@/testing/fakeNavigation';
import { runScenario } from '@/testing/scenarios';
import { setTextSize } from '@/ui/testing';
import { HelpScreen } from '../Help';
import { settle, show } from '../testing';

const press = async (name: string) => {
  await fireEvent.press(screen.getByRole('button', { name }));
  await settle();
};

describe('help', () => {
  beforeEach(async () => {
    setTextSize(1);
    await runScenario('day7');
    await show(<HelpScreen />);
  });

  afterEach(async () => {
    await cleanup();
    jest.restoreAllMocks();
  });

  it('starts an email with what helps us find the problem', async () => {
    const open = jest.spyOn(Linking, 'openURL').mockResolvedValue();

    await press('Write to us');

    const [[address]] = open.mock.calls;

    expect(address).toMatch(/^mailto:ethan\.t\.neff@gmail\.com\?/u);
    expect(decodeURIComponent(address)).toMatch(
      /subject=Help with Oddquest&body=\s+Oddquest \d+\.\d+\.\d.*on (?:Android|iOS) /u,
    );
  });

  it('shows the address on a phone without an email app', async () => {
    jest.spyOn(Linking, 'openURL').mockRejectedValue(new Error('no'));
    await press('Write to us');

    expect(
      screen.getByText(
        'This phone has no email app. Write to ethan.t.neff@gmail.com from anywhere else.',
      ),
    ).toBeTruthy();
  });

  it('looks for a missing plan, and says what it found', async () => {
    await press('Restore purchases');

    expect(screen.getByText(/has no Oddquest\+ plan/u)).toBeTruthy();
  });

  it.each([
    ['Sign in', 'SignIn'],
    ['Daily reminder', 'Reminder'],
  ])('leads from "%s" to where it is solved', async (name, route) => {
    await press(name);

    expect(fakeNavigation.navigate).toHaveBeenCalledWith(route);
  });
});
