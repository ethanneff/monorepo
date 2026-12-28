import { describe, expect, it } from '@jest/globals';
import { makePhone } from '../testing';

const turnOff = (phone: ReturnType<typeof makePhone>) => {
  phone.open().getState().actions.setStatistics(false);
};

const isOn = (phone: ReturnType<typeof makePhone>): boolean | undefined =>
  phone.open().getState().settings.statistics;

/** Changes the saved text the way damage would. */
const damage = (
  phone: ReturnType<typeof makePhone>,
  change: (text: string) => string,
) => {
  for (const [path, text] of phone.files) {
    phone.files.set(path, change(text));
  }
};

describe('statistics', () => {
  it('are undecided for someone new, also after a restart', () => {
    const phone = makePhone();

    phone.open().getState().actions.goToStep('pace');

    expect(isOn(phone)).toBeUndefined();
    expect(phone.reports).toStrictEqual([]);
  });

  it.each([true, false])('stay %s after everything is deleted', (choice) => {
    const phone = makePhone();
    const { actions } = phone.open().getState();

    actions.setStatistics(choice);
    actions.removeAll();

    expect(isOn(phone)).toBe(choice);
  });

  it.each([
    ['is damaged', '"settings":{"statistics":"no"}'],
    ['lost everything around it', '"settings":null'],
  ])('are off when the choice %s', (_name, settings) => {
    const phone = makePhone();

    turnOff(phone);
    damage(phone, (text) =>
      text.replace('"settings":{"statistics":false}', () => settings),
    );

    expect(phone.files.get('stretch-1/state')).toContain(settings);
    expect(isOn(phone)).toBe(false);
  });

  it('are off when the settings are missing', () => {
    const phone = makePhone();

    turnOff(phone);
    damage(phone, (text) => text.replace('"settings"', '"sett"'));

    expect(isOn(phone)).toBe(false);
  });

  it('are off when nothing saved can be read', () => {
    const phone = makePhone();

    turnOff(phone);
    damage(phone, (text) => text.slice(0, 40));

    expect(isOn(phone)).toBe(false);
  });
});
