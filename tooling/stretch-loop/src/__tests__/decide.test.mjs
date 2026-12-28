import assert from 'node:assert/strict';
import { test } from 'node:test';
import { decide } from '../decide.mjs';

const round = (number, low, open, kind = 'partial') => ({
  kind,
  number,
  open,
  scores: { Onboarding: 9.9, Revenue: low },
});

test('starts with a full round', () => {
  assert.deepEqual(decide([]), { action: 'round', kind: 'full' });
});

test('regrades in part, and in full every third round', () => {
  const one = round(1, 3, 40, 'full');
  const two = round(2, 5, 30);
  assert.equal(decide([one]).kind, 'partial');
  assert.equal(decide([one, two]).kind, 'full');
});

test('exactly 9 is not over 9', () => {
  assert.equal(decide([round(1, 9, 1, 'full')]).kind, 'partial');
});

test('is done only after a full regrade and a second set of graders', () => {
  const partial = round(2, 9.25, 1);
  const full = round(3, 9.25, 1, 'full');
  const confirm = round(4, 9.15, 2, 'confirm');
  assert.deepEqual(decide([partial]), { action: 'round', kind: 'full' });
  assert.deepEqual(decide([full]), { action: 'round', kind: 'confirm' });
  assert.deepEqual(decide([full, confirm]), { action: 'done' });
});

test('keeps going when the second set of graders disagrees', () => {
  const rounds = [round(3, 9.25, 1, 'full'), round(4, 7, 5, 'confirm')];
  assert.equal(decide(rounds).action, 'round');
});

test('pauses after two rounds in a row without progress', () => {
  const rounds = [round(1, 6, 10), round(2, 6, 10), round(3, 5, 12)];
  assert.deepEqual(decide(rounds), { action: 'pause', reason: 'no progress' });
});

test('fewer problems or a higher lowest score counts as progress', () => {
  assert.equal(
    decide([round(1, 6, 10), round(2, 6, 10), round(3, 6, 9)]).action,
    'round',
  );
  assert.equal(
    decide([round(1, 6, 10), round(2, 6, 10), round(3, 6.5, 12)]).action,
    'round',
  );
});

test('pauses after ten rounds, and confirming rounds do not count', () => {
  const rounds = Array.from({ length: 10 }, (_, index) =>
    round(index + 1, 2 + index / 2, 50 - index),
  );
  assert.equal(decide(rounds.slice(0, 9)).action, 'round');
  assert.deepEqual(decide(rounds), { action: 'pause', reason: '10 rounds' });
  const confirmed = [...rounds.slice(0, 9), round(10, 7, 40, 'confirm')];
  assert.equal(decide(confirmed).action, 'round');
});

test('resuming starts both pause counts again', () => {
  const rounds = [round(1, 6, 10), round(2, 6, 10), round(3, 5, 12)];
  assert.equal(decide(rounds, { resumedAfter: 3 }).action, 'round');
});
