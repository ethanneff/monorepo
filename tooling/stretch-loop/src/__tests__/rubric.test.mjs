import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { parseRubric } from '../rubric.mjs';

const file = new URL('../../RUBRIC.md', import.meta.url);

test('reads categories and checks from the rubric', () => {
  const markdown = [
    '# Rubric',
    '## Grading',
    '| Severity | Points |',
    '## Revenue',
    '| Check | What | Proof |',
    '| R1 | Buying works | Walk |',
  ].join('\n');
  assert.deepEqual(parseRubric(markdown), [
    { checks: ['R1'], name: 'Revenue' },
  ]);
});

test('the real rubric has the 11 categories, with 6 to 12 unique checks each', () => {
  const rubric = parseRubric(readFileSync(file, 'utf8'));
  assert.deepEqual(
    rubric.map(({ name }) => name),
    [
      'Onboarding',
      'Habit loop',
      'Revenue',
      'Ease of use',
      'Visual design',
      'Accessibility',
      'Challenge quality',
      'Speed and reliability',
      'Privacy and security',
      'Code and tests',
      'Store readiness',
    ],
  );
  for (const { checks, name } of rubric) {
    assert.ok(checks.length >= 6 && checks.length <= 12, name);
  }
  const all = rubric.flatMap(({ checks }) => checks);
  assert.equal(new Set(all).size, all.length);
});
