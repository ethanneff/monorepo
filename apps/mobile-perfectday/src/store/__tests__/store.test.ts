import { beforeEach, describe, expect, it } from '@jest/globals';
import { makeDisks } from '@shared/storage/testing';
import { addDays } from '@shared/time';
import { getSteps } from '@/rules/blocks';
import { MONDAY, travel } from '@/testing/time';
import { toSaved } from '../saved';
import { createDayStore } from '../store';
import { clean } from '../text';

const open = (disks = makeDisks()) => ({
  disks,
  store: createDayStore({ openDisk: disks.open(), report: disks.report }),
});

const start = () => {
  const { store } = open();

  store.getState().actions.begin('Sunny');

  return store.getState;
};

describe('what is saved', () => {
  beforeEach(() => {
    travel(MONDAY);
  });

  it('is all there after the app was closed in the middle of a block', () => {
    const { disks, store } = open();

    store.getState().actions.begin('Ray');
    store.getState().actions.tick('morning-water');

    const again = open(disks).store.getState();

    expect(toSaved(again)).toStrictEqual(toSaved(store.getState()));
    expect(again.ticks[`${MONDAY} morning-water`].isDone).toBe(true);
    expect(disks.reports).toStrictEqual([]);
  });

  it('keeps the rest when a part is damaged, and says so', () => {
    const { disks, store } = open();

    store.getState().actions.begin('Ray');
    store.getState().actions.addLibraryBlock('night');

    for (const [key, text] of disks.files) {
      disks.files.set(
        key,
        text.replace('"id":"night","position"', '"id":7,"position"'),
      );
    }

    const again = open(disks).store.getState();

    expect(Object.keys(again.blocks)).toStrictEqual(['morning']);
    expect(again.profiles.me.petName).toBe('Ray');
    expect(disks.reports).not.toStrictEqual([]);
  });

  it('leaves nothing to read after everything is deleted', () => {
    const { disks, store } = open();

    store.getState().actions.begin('Marker');
    store.getState().actions.addOwnBlock({ name: 'Marker', steps: ['Marker'] });
    store.wipe();

    expect(JSON.stringify([...disks.files])).not.toContain('Marker');
    expect(open(disks).store.getState().blocks).toStrictEqual({});
  });
});

describe('changes', () => {
  beforeEach(() => {
    travel(MONDAY);
  });

  it('leave nothing of the person or their account after forgetting', () => {
    const get = start();

    get().actions.openAccount('ann', 'ann@example.com');
    get().actions.addOwnStep('morning', { name: 'Sing' });
    get().actions.forget();

    const { addedOn, blocks, owner, ownerEmail, unsent } = get();

    expect({ addedOn, blocks, owner, ownerEmail, unsent }).toStrictEqual({
      addedOn: undefined,
      blocks: {},
      owner: undefined,
      ownerEmail: undefined,
      unsent: {},
    });
  });

  it('always get a later time than before, even if the clock went back', () => {
    const get = start();

    get().actions.openAccount('ann');
    const before = get().blocks.morning.updatedAt;

    travel(addDays(MONDAY, -30));
    get().actions.editBlock('morning', { why: 'Calm' });

    expect(get().blocks.morning.updatedAt).toBeGreaterThan(before);
    expect(get().unsent['blocks/morning']).toBe(get().blocks.morning.updatedAt);
  });

  it('let the week’s own step join, and the next one wait', () => {
    const get = start();

    expect(get().actions.addOwnStep('morning', { name: ' Sing ' })).toBe(
      'joined',
    );
    expect(get().actions.addOwnStep('morning', { name: 'Dance' })).toBe(
      'waits',
    );
    expect(get().actions.addOwnStep('morning', { name: '  ' })).toBe('empty');
    expect(getSteps(get(), 'morning').map(({ name }) => name)).toContain(
      'Sing',
    );
  });

  it('let "I do this" join without using the week’s step', () => {
    const get = start();

    get().actions.startStep('morning-teeth');

    expect(get().steps['morning-teeth'].state).toBe('active');
    expect(get().addedOn).toBeUndefined();
  });

  it('empty what someone wrote in a block they remove, and keep its days', () => {
    const get = start();
    const id = String(
      get().actions.addOwnBlock({
        name: 'Marker',
        steps: ['Marker'],
        why: 'Marker',
      }),
    );

    get().actions.tickAll(id);
    get().actions.removeBlock(id);

    expect(JSON.stringify(get())).not.toContain('Marker');
    expect(Object.values(get().ticks)).toHaveLength(1);
  });

  it('never leave a block without a step that counts', () => {
    const get = start();

    get().actions.startStep('morning-teeth');
    get().actions.removeStep('morning-curtains');
    get().actions.removeStep('morning-water');

    expect(get().steps['morning-teeth'].isCore).toBe(true);
  });

  it('move steps within the block, and not past its ends', () => {
    const get = start();
    const order = () => getSteps(get(), 'morning').map(({ id }) => id);

    get().actions.moveStep('morning-curtains', 1);

    expect(order()).toStrictEqual(['morning-water', 'morning-curtains']);

    get().actions.moveStep('morning-curtains', 1);
    get().actions.moveStep('morning-water', -1);

    expect(order()).toStrictEqual(['morning-water', 'morning-curtains']);
  });

  it('carry out what someone picks in a review', () => {
    const get = start();
    const { choose } = get().actions;

    choose(MONDAY, {
      blockId: 'morning',
      choice: 'move_step_first',
      stepId: 'morning-water',
    });

    expect(getSteps(get(), 'morning')[0].id).toBe('morning-water');

    choose(MONDAY, { blockId: 'morning', choice: 'change_start' });

    expect(get().blocks.morning.remindAt).toStrictEqual({
      hour: 7,
      minute: 30,
    });

    get().actions.startStep('morning-teeth');
    choose(MONDAY, { blockId: 'morning', choice: 'core_only' });

    expect(get().steps['morning-teeth'].state).toBe('waiting');
    expect(Object.keys(get().choices)).toStrictEqual([`${MONDAY} morning`]);
  });
});

describe('a text someone typed', () => {
  beforeEach(() => {
    travel(MONDAY);
  });

  it('loses half emojis and letters without a code, and is cut short', () => {
    const half = String.fromCodePoint(0xd8_3d);

    expect(clean(` a${half}b\0🌅 `, 60)).toBe('ab🌅');
    expect(clean('x'.repeat(99), 60)).toHaveLength(60);
    expect(clean(' \n ', 60)).toBeUndefined();
  });
});
