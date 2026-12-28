import { describe, expect, it } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { createServices } from '../../createServices';
import { fakeProviders } from '../../testing/fakeProviders';
import { ServicesCheck } from '../ServicesCheck';

const setup = async () => {
  const fakes = fakeProviders();
  await render(<ServicesCheck services={createServices(fakes.config)} />);
  return fakes;
};

const press = async (title: string) => {
  await fireEvent.press(screen.getByText(title));
};

describe('servicesCheck', () => {
  it('sends a test event', async () => {
    expect.assertions(1);

    const { calls } = await setup();

    await press('Send event');

    expect(calls).toContain('analyticsA.track:services_checked');
  });

  it('sends a test error', async () => {
    expect.assertions(1);

    const { calls } = await setup();

    await press('Send error');

    expect(calls).toContain('errorsA.capture:Services check');
  });

  it('shows the result of an action', async () => {
    expect.assertions(1);

    await setup();

    await press('Check premium');

    await expect(
      screen.findByText('Check premium: true'),
    ).resolves.toBeTruthy();
  });

  it('sets a dated reminder and cancels every test reminder', async () => {
    expect.assertions(2);

    const { calls } = await setup();

    await press('Remind me once in 2 minutes');
    await press('Cancel reminders');

    expect(calls).toContain('reminders.setOnce:services-check-once');
    expect(calls).toContain('reminders.cancelAll:services-check');
  });

  it('shows the message when an action fails', async () => {
    expect.assertions(1);

    await render(<ServicesCheck services={createServices({})} />);

    await press('Turn on notifications');

    await expect(
      screen.findByText('Turn on notifications: push is not configured'),
    ).resolves.toBeTruthy();
  });

  it('signs in with the typed email and code', async () => {
    expect.assertions(2);

    const { calls } = await setup();

    await fireEvent.changeText(screen.getByPlaceholderText('Email'), 'a@b.c');
    await press('Send code');
    await fireEvent.changeText(screen.getByPlaceholderText('Code'), '123456');
    await press('Verify code');

    expect(calls).toContain('auth.sendCode:a@b.c');
    expect(calls).toContain('auth.verifyCode:a@b.c');
  });

  it('asks again before deleting the account', async () => {
    expect.assertions(2);

    const { calls } = await setup();

    await press('Delete account');

    expect(calls).not.toContain('auth.deleteAccount');

    await press('Really delete my account');

    expect(calls).toContain('auth.deleteAccount');
  });
});
