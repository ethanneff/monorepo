import { beforeEach, describe, expect, it } from '@jest/globals';
import { addDays } from '@shared/time';
import { useDay } from '@/store/store';
import { at, MONDAY, startOver, travel } from '@/testing/time';
import { getDoneDays } from '../blocks';
import { getDueBlock, getFirstBlock, getLaterBlock } from '../due';
import { getPace } from '../pace';
import { isBlockOffered } from '../ramp';

const TUESDAY = addDays(MONDAY, 1);
const get = () => useDay.getState();

describe('what is due', () => {
  beforeEach(() => {
    startOver();
  });

  it('is the morning until the afternoon, and the night from 8 pm', () => {
    get().actions.addLibraryBlock('night');

    const due = (hour: number) => getDueBlock(get(), at(TUESDAY, hour))?.id;

    expect([8, 15, 16, 19, 20, 23].map((hour) => due(hour))).toStrictEqual([
      'morning',
      'morning',
      undefined,
      undefined,
      'night',
      'night',
    ]);
  });

  it('is the first block all of the first day, whenever that begins', () => {
    const due = (hour: number) => getDueBlock(get(), at(MONDAY, hour))?.id;

    expect([8, 17, 23].map((hour) => due(hour))).toStrictEqual([
      'morning',
      'morning',
      'morning',
    ]);
    expect(getFirstBlock(at(MONDAY, 8)).id).toBe('morning');
    expect(getFirstBlock(at(MONDAY, 17)).id).toBe('night');
    expect(getFirstBlock(at(MONDAY, 1)).id).toBe('night');
  });

  it('is an own block from the part of the day someone gave it', () => {
    const id = get().actions.addOwnBlock({
      name: 'Read in bed',
      steps: ['One page'],
      usualTime: { hour: 20, minute: 0 },
    });

    get().actions.tickAll('morning');
    get().actions.editBlock(String(id), { name: 'Read' });

    expect(getDueBlock(get(), at(MONDAY, 12))).toBeUndefined();
    expect(getDueBlock(get(), at(MONDAY, 19))?.id).toBe(id);
  });

  it('follows the order of the day, and leaves what was missed long ago', () => {
    const { addLibraryBlock, tickAll } = get().actions;

    for (const id of ['night', 'wind-down', 'plan', 'get-going']) {
      addLibraryBlock(id);
    }

    const due = (hour: number, minute = 0) =>
      getDueBlock(get(), at(TUESDAY, hour, minute))?.id;

    expect([due(7), due(8, 45), due(10, 45)]).toStrictEqual([
      'morning',
      'morning',
      'get-going',
    ]);
    expect([due(21, 30), due(23)]).toStrictEqual(['night', 'night']);

    travel(TUESDAY, 21, 30);
    tickAll('night');

    expect(due(21, 40)).toBe('wind-down');
  });

  it('comes on the days someone picked, for an own block too', () => {
    const id = String(
      get().actions.addOwnBlock({
        name: 'Gym',
        steps: ['Go'],
        weekdays: [0, 2, 4],
      }),
    );

    expect(getPace(get().blocks[id])).toStrictEqual({ enough: 9, window: 28 });

    get().actions.setDays('morning', [5, 6]);

    expect(getDueBlock(get(), at(TUESDAY, 8))?.id).not.toBe('morning');

    get().actions.setDays('morning', undefined);

    expect(getDueBlock(get(), at(TUESDAY, 8))?.id).toBe('morning');
  });

  it('comes at another time once someone moves it', () => {
    get().actions.setUsualTime('morning', { hour: 12, minute: 0 });

    expect(getDueBlock(get(), at(TUESDAY, 10))).toBeUndefined();
    expect(getDueBlock(get(), at(TUESDAY, 11))?.id).toBe('morning');
  });

  it('stays due for three hours after a time someone picked', () => {
    get().actions.editBlock('morning', { remindAt: { hour: 15, minute: 0 } });

    expect(getDueBlock(get(), at(TUESDAY, 17, 59))?.id).toBe('morning');
    expect(getDueBlock(get(), at(TUESDAY, 18))).toBeUndefined();
  });

  it('is nothing once it is done, and says what comes later', () => {
    get().actions.addLibraryBlock('night');
    get().actions.tickAll('morning');

    expect(getDueBlock(get(), at(MONDAY, 9))).toBeUndefined();
    expect(getLaterBlock(get(), at(MONDAY, 9))?.block.id).toBe('night');
  });

  it('still counts after midnight for the evening before', () => {
    get().actions.addLibraryBlock('night');
    travel(TUESDAY, 1);
    get().actions.tickAll('night');

    expect(getDoneDays(get(), 'night')).toStrictEqual([MONDAY]);
  });

  it('comes an hour before the time someone picked', () => {
    const id = get().actions.addOwnBlock({
      name: 'Guitar',
      remindAt: { hour: 13, minute: 0 },
      steps: ['Play one song'],
    });

    expect(getDueBlock(get(), at(MONDAY, 11, 59))?.id).toBe('morning');
    expect(getDueBlock(get(), at(MONDAY, 12))?.id).toBe(id);
  });

  it('comes in the evening once someone moves a morning block there', () => {
    get().actions.setUsualTime('morning', { hour: 20, minute: 0 });

    expect(getDueBlock(get(), at(TUESDAY, 20))?.id).toBe('morning');
  });

  it('keeps to the days of a work week, and waits with a weekly one', () => {
    get().actions.setDays('morning', [0, 1, 2, 3, 4]);

    expect(getDueBlock(get(), at(addDays(MONDAY, 5), 8))).toBeUndefined();

    get().actions.setDays('morning', [4]);

    expect(getDueBlock(get(), at(addDays(MONDAY, 5), 8))?.id).toBe('morning');
  });

  it('offers no new block every day to someone with a work week', () => {
    get().actions.setDays('morning', [0, 1, 2, 3, 4]);

    expect(isBlockOffered(get(), TUESDAY)).toBe(false);
  });
});
