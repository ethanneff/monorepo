import { describe, expect, it } from '@jest/globals';
import { render } from '@testing-library/react-native';
import { type ReactElement } from 'react';
import { MemoryRow } from '../MemoryRow';
import { RingMeter } from '../RingMeter';
import { Stat } from '../Stat';
import { getStyles, LARGEST_TEXT, noop, setTextSize } from '../testing';

const memory = (
  <MemoryRow
    category="creative"
    challenge="Draw your street from memory."
    day="2026-12-22"
    onPress={noop}
    photoUri="file:///phone/a.jpg"
  />
);

const meter = (
  <RingMeter
    newDays={3}
    size="small"
    value={46}
  />
);

const getOutside = async (part: ReactElement, textSize: number) => {
  setTextSize(textSize);
  await render(part);

  return getStyles(() => true)[0];
};

describe('the largest text', () => {
  it.each([
    ['a memory', memory],
    ['a small meter', meter],
  ])('turns %s from a row into a column', async (_name, part) => {
    await expect(getOutside(part, 1)).resolves.toMatchObject({
      flexDirection: 'row',
    });
    await expect(getOutside(part, LARGEST_TEXT)).resolves.toMatchObject({
      flexDirection: 'column',
    });
  });

  it('gives every number a line of its own', async () => {
    const stat = (
      <Stat
        label="days in a row"
        value={25}
      />
    );

    await expect(getOutside(stat, 1)).resolves.toMatchObject({
      flexBasis: 88,
    });
    await expect(getOutside(stat, LARGEST_TEXT)).resolves.toMatchObject({
      flexBasis: '100%',
    });
  });
});
