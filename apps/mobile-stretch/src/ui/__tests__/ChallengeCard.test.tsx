import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';
import { render, screen } from '@testing-library/react-native';
import { AccessibilityInfo } from 'react-native';
import { gradients } from '@/theme';
import { type Category } from '@/types';
import { ChallengeCard } from '../ChallengeCard';
import { getStyles, LARGEST_TEXT, setTextSize } from '../testing';

const text = 'Draw your street from memory.';

const card = (isOpen?: boolean) => (
  <ChallengeCard
    category="creative"
    isOpen={isOpen}
    minutes={5}
    text={text}
  />
);

const getRings = () => getStyles(({ borderWidth = 0 }) => borderWidth > 8);

const getSize = () =>
  Math.max(
    ...getStyles((style) => 'fontSize' in style).map(
      (style) => (style as { fontSize: number }).fontSize,
    ),
  );

describe('challengeCard', () => {
  beforeEach(() => {
    setTextSize(1);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('reads the challenge, its category, and its length together', async () => {
    await render(card());

    expect(screen.getByLabelText(`${text} Creative, 5 minutes`)).toBeTruthy();
  });

  it('says that a trip takes more time', async () => {
    await render(
      <ChallengeCard
        category="creative"
        minutes={5}
        text={text}
        trip
      />,
    );

    expect(
      screen.getByLabelText(`${text} Creative, 5 minutes, plus the trip`),
    ).toBeTruthy();
    expect(screen.getByText('5 minutes, plus the trip')).toBeTruthy();
  });

  it('can say something else on its cover', async () => {
    await render(
      <ChallengeCard
        category="creative"
        closedTitle="Your first challenge is ready"
        isOpen={false}
        minutes={1}
        text={text}
      />,
    );

    expect(screen.getByLabelText('Your first challenge is ready')).toBeTruthy();
    expect(screen.queryByText('Today’s challenge is ready')).toBeNull();
  });

  it('says one minute, not one minutes', async () => {
    await render(
      <ChallengeCard
        category="social"
        minutes={1}
        text={text}
      />,
    );

    expect(screen.getByText('1 minute')).toBeTruthy();
  });

  it.each<Category>([
    'adventurous',
    'creative',
    'mindful',
    'reflective',
    'social',
  ])('is drawn in the colors of %s', async (category) => {
    await render(
      <ChallengeCard
        category={category}
        minutes={3}
        text={text}
      />,
    );

    expect(
      getStyles(({ backgroundImage }) =>
        JSON.stringify([backgroundImage]).includes(
          gradients[category].join(', '),
        ),
      ),
    ).not.toHaveLength(0);
  });

  it('keeps a closed challenge secret, also from a screen reader', async () => {
    await render(card(false));

    expect(screen.getByLabelText('Today’s challenge is ready')).toBeTruthy();
    expect(screen.queryByText(text)).toBeNull();
    expect(screen.queryByLabelText(text, { exact: false })).toBeNull();
  });

  it('opens with rings', async () => {
    const { rerender } = await render(card(false));
    await rerender(card(true));

    expect(screen.getByText(text)).toBeTruthy();
    expect(screen.queryByLabelText('Today’s challenge is ready')).toBeNull();
    expect(getRings()).toHaveLength(3);
  });

  it('has no rings when it was open from the start', async () => {
    await render(card(true));

    expect(getRings()).toHaveLength(0);
  });

  it('opens without rings when the phone asks for less motion', async () => {
    jest
      .spyOn(AccessibilityInfo, 'isReduceMotionEnabled')
      .mockResolvedValue(true);
    const { rerender } = await render(card(false));
    await rerender(card(true));

    expect(screen.getByText(text)).toBeTruthy();
    expect(getRings()).toHaveLength(0);
  });

  it('gives a short challenge bigger letters than a long one', async () => {
    await render(card());
    const short = getSize();
    await render(
      <ChallengeCard
        category="creative"
        minutes={5}
        text={'long '.repeat(22)}
      />,
    );

    expect(getSize()).toBeLessThan(short);
  });

  it('stops growing before a long word would break', async () => {
    setTextSize(LARGEST_TEXT);
    await render(card());

    expect(getSize() * LARGEST_TEXT).toBeLessThan(45);
  });
});
