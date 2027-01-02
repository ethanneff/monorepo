import { beforeEach, describe, expect, it } from '@jest/globals';
import { addDays } from '@shared/time';
import { useDay } from '@/store/store';
import { at, finishOn, MONDAY, startOver, travel } from '@/testing/time';
import { getBlockDay, getDoneDays } from '../blocks';
import { getAppDay, getMinutes, listDays, toClock } from '../day';
import { getDueBlock, getFirstBlock, getLaterBlock } from '../due';
import { getLevel } from '../level';
import { countSkipsLeft, getDayKind, isComingBack } from '../misses';
import { getMood } from '../mood';
import { isBlockOffered } from '../ramp';

const day = (count: number): string => addDays(MONDAY, count);
const get = () => useDay.getState();

describe('the day', () => {
  beforeEach(() => {
    startOver();
  });

  it.each([
    [0, 30, '2027-01-04'],
    [2, 59, '2027-01-04'],
    [3, 0, '2027-01-05'],
    [23, 59, '2027-01-05'],
  ])('at %i:%i belongs to %s', (hour, minute, wanted) => {
    expect(getAppDay(at('2027-01-05', hour, minute))).toBe(wanted);
  });

  it('ends at 3 also when summer time begins and ends', () => {
    // Clocks in Los Angeles go from 2 to 3, and later from 2 back to 1.
    expect(getAppDay(at('2027-03-14', 3, 1))).toBe('2027-03-14');
    expect(getAppDay(at('2027-03-14', 1, 30))).toBe('2027-03-13');
    expect(getAppDay(at('2027-11-07', 2, 30))).toBe('2027-11-06');
    expect(getAppDay(at('2027-11-07', 3, 0))).toBe('2027-11-07');
    expect(listDays('2027-03-12', '2027-03-16')).toHaveLength(5);
  });

  it('counts its minutes from 3 am', () => {
    expect(getMinutes({ hour: 3, minute: 0 })).toBe(0);
    expect(getMinutes({ hour: 2, minute: 59 })).toBe(1439);
    expect(toClock(getMinutes({ hour: 1, minute: 15 }))).toStrictEqual({
      hour: 1,
      minute: 15,
    });
  });
});

describe('what is due', () => {
  beforeEach(() => {
    startOver();
  });

  it('is the morning until the afternoon, and the night from 8 pm', () => {
    get().actions.addLibraryBlock('night');

    const due = (hour: number) => getDueBlock(get(), at(day(1), hour))?.id;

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

  it('stays due for three hours after a time someone picked', () => {
    get().actions.editBlock('morning', { remindAt: { hour: 15, minute: 0 } });

    expect(getDueBlock(get(), at(day(1), 17, 59))?.id).toBe('morning');
    expect(getDueBlock(get(), at(day(1), 18))).toBeUndefined();
  });

  it('is nothing once it is done, and says what comes later', () => {
    get().actions.addLibraryBlock('night');
    get().actions.tickAll('morning');

    expect(getDueBlock(get(), at(MONDAY, 9))).toBeUndefined();
    expect(getLaterBlock(get(), at(MONDAY, 9))?.block.id).toBe('night');
  });

  it('still counts after midnight for the evening before', () => {
    get().actions.addLibraryBlock('night');
    travel(day(1), 1);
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
});

describe('done days and levels', () => {
  beforeEach(() => {
    startOver();
  });

  it('needs every core step, and no other', () => {
    const { startStep, tick } = get().actions;

    startStep('morning-teeth');
    tick('morning-curtains');

    expect(getBlockDay(get(), 'morning', MONDAY)).toMatchObject({
      isDone: false,
      isStarted: true,
    });

    tick('morning-water');

    expect(getDoneDays(get())).toStrictEqual([MONDAY]);

    tick('morning-water');

    expect(getDoneDays(get())).toStrictEqual([]);
  });

  it.each([
    [0, 1, 3],
    [2, 1, 1],
    [3, 2, 7],
    [9, 2, 1],
    [10, 3, 15],
    [299, 8, 1],
    [300, 9, 100],
    [401, 10, 99],
  ])('%i finished blocks are level %i', (done, level, next) => {
    const { level: found, next: left } = getLevel(done);

    expect([found, left]).toStrictEqual([level, next]);
  });

  it('leaves past days alone when a step is taken out', () => {
    finishOn([0, 1, 2]);
    get().actions.removeStep('morning-water');

    expect(getDoneDays(get())).toHaveLength(3);
  });
});

describe('a missed day', () => {
  beforeEach(() => {
    startOver();
  });

  it('comes after two free days in a week, and the free ones come back', () => {
    finishOn([0]);

    const kinds = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((count) =>
      getDayKind(get(), day(count), day(10)),
    );

    expect(kinds).toStrictEqual([
      'done',
      'skipped',
      'skipped',
      'missed',
      'missed',
      'missed',
      'missed',
      'skipped',
      'skipped',
      'missed',
    ]);
    expect(countSkipsLeft(get(), day(2))).toBe(1);
    expect(countSkipsLeft(get(), day(7))).toBe(2);
  });

  it('makes the pet sad until one step is ticked', () => {
    finishOn([0]);
    travel(day(4));

    expect(getMood(get(), at(day(2)))).toBe('need');
    expect(getMood(get(), at(day(4)))).toBe('sad');

    get().actions.tick('morning-water');

    expect(getMood(get(), at(day(4)))).toBe('calm');
  });

  it('is over after one step, also the next morning', () => {
    finishOn([0]);
    travel(day(4));
    get().actions.tick('morning-water');

    expect(isComingBack(get(), at(day(5)))).toBe(false);
    expect(isComingBack(get(), at(day(9)))).toBe(true);
  });

  it('is treated the same after three weeks away, on any day of the week', () => {
    finishOn([0]);

    expect(
      [21, 22, 23, 24].map((count) => isComingBack(get(), at(day(count)))),
    ).toStrictEqual([true, true, true, true]);
  });

  it('can’t happen on the first day', () => {
    expect(isComingBack(get(), at(MONDAY))).toBe(false);
    expect(getMood(get(), at(MONDAY))).toBe('need');
  });
});

describe('one more block', () => {
  beforeEach(() => {
    startOver();
  });

  it('is offered after 10 good days in 14, and not before', () => {
    finishOn([0, 1, 2, 3, 4, 7, 8, 9, 10]);

    expect(isBlockOffered(get(), day(10))).toBe(false);

    finishOn([11]);

    expect(get().blocks.morning.state).toBe('learned');
    expect(isBlockOffered(get(), day(11))).toBe(true);
  });

  it('waits a week after "not yet"', () => {
    finishOn([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
    get().actions.waitWithBlock();

    expect(isBlockOffered(get(), day(15))).toBe(false);
    expect(isBlockOffered(get(), day(16))).toBe(true);
  });

  it('waits for the newest block', () => {
    finishOn([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
    get().actions.addLibraryBlock('night');

    expect(isBlockOffered(get(), day(9))).toBe(false);
  });

  it('can always be had by someone who removed everything', () => {
    get().actions.removeBlock('morning');

    expect(isBlockOffered(get(), MONDAY)).toBe(true);
  });
});
