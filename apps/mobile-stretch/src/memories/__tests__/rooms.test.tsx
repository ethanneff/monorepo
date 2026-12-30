import { beforeEach, describe, expect, it } from '@jest/globals';
import { render, screen } from '@testing-library/react-native';
import { StyleSheet, type ViewStyle } from 'react-native';
import { PlusRow } from '@/ui/PlusRow';
import { getStyles, noop, setTextSize } from '@/ui/testing';
import { SearchLink } from '../SearchLink';
import { WeekTitle } from '../WeekTitle';

const getCardGap = (): ViewStyle['gap'] => {
  const { style } = screen.getByRole('button').props as { style: ViewStyle };

  return StyleSheet.flatten(style)?.gap;
};

const getWeekHeight = async (hasRecap: boolean) => {
  await render(
    <WeekTitle
      hasRecap={hasRecap}
      title="This week"
      week="2026-12-28"
    />,
  );

  const [{ minHeight, paddingTop }] = getStyles(
    ({ paddingTop: top }) => top !== undefined,
  );

  return Number(minHeight) - Number(paddingTop);
};

describe('the room on the memories page', () => {
  beforeEach(() => {
    setTextSize(1);
  });

  it('lines up the words of the two cards', async () => {
    await render(<SearchLink isPlus={false} />);

    const gap = getCardGap();

    await screen.unmount();
    await render(
      <PlusRow
        detail="Which days feel longest to you"
        icon="magnify"
        onPress={noop}
        title="Insights"
      />,
    );

    expect(gap).toBe(getCardGap());
  });

  it('keeps a title without "Look back" in the middle of its room', async () => {
    await getWeekHeight(false);

    expect(
      getStyles(({ alignContent }) => alignContent === 'center'),
    ).toHaveLength(1);
  });

  // "Look back" is 48 high, and lifts the title of a week that has it.
  it.each([true, false])(
    'is the same above a week whose recap is %s',
    async (hasRecap) => {
      await expect(getWeekHeight(hasRecap)).resolves.toBe(48);
    },
  );
});
