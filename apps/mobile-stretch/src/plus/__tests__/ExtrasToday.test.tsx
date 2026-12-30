import { beforeEach, describe, expect, it } from '@jest/globals';
import { render } from '@testing-library/react-native';
import { makeEntry } from '@/rules/testing';
import { getStyles, setTextSize } from '@/ui/testing';
import { ExtrasToday } from '../ExtrasToday';

describe('the extras of today', () => {
  beforeEach(() => {
    setTextSize(1);
  });

  it('keeps "Put it back" closer to its own challenge than to the next', async () => {
    const entries = ['social-001', 'social-002'].map((challengeId) =>
      makeEntry('2026-12-28', {
        challengeId,
        id: challengeId,
        source: 'extra',
        status: 'active',
      }),
    );

    await render(<ExtrasToday entries={entries} />);

    const pulled = getStyles(({ marginTop }) => Number(marginTop) < 0);
    const apart = getStyles(({ gap }) => Number(gap) >= 20);

    expect(pulled).toHaveLength(2);
    expect(apart).toHaveLength(1);
  });
});
