import type { Entry } from '../types';

export const makeEntry = (
  day: string,
  overrides: Partial<Entry> = {},
): Entry => ({
  challengeId: 'c1',
  day,
  id: `${day}-${overrides.challengeId ?? 'c1'}-${overrides.status ?? 'done'}`,
  source: 'daily',
  status: 'done',
  updatedAt: 0,
  ...overrides,
});
