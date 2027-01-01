import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { render, screen, userEvent } from '@testing-library/react-native';
import { RatingScale } from '../RatingScale';
import { noop, setTextSize } from '../testing';

const scale = (onChange: (value: number) => void = noop, value?: 4) => (
  <RatingScale
    accessibilityLabel="Did today feel longer?"
    high="Much longer"
    low="It flew by"
    onChange={onChange}
    value={value}
  />
);

describe('ratingScale', () => {
  beforeEach(() => {
    setTextSize(1);
  });

  it('has five steps, with words at both ends', async () => {
    await render(scale());

    expect(screen.getByText('It flew by')).toBeTruthy();
    expect(screen.getByText('Much longer')).toBeTruthy();
    expect(
      screen
        .getAllByRole('radio')
        .map(({ props }) => props.accessibilityLabel as string),
    ).toStrictEqual([
      '1 of 5, It flew by',
      '2 of 5',
      '3 of 5',
      '4 of 5',
      '5 of 5, Much longer',
    ]);
  });

  it('answers with one tap', async () => {
    const handleChange = jest.fn();
    await render(scale(handleChange));
    await userEvent.press(screen.getByRole('radio', { name: '2 of 5' }));

    expect(handleChange).toHaveBeenCalledTimes(1);
    expect(handleChange).toHaveBeenCalledWith(2);
  });

  it('marks only the answer', async () => {
    await render(scale(noop, 4));

    expect(screen.getAllByRole('radio', { checked: true })).toHaveLength(1);
    expect(
      screen.getByRole('radio', { checked: true, name: '4 of 5' }),
    ).toBeTruthy();
  });
});
