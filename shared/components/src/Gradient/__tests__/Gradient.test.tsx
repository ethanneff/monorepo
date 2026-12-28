import { describe, expect, it } from '@jest/globals';
import { render, screen } from '@testing-library/react-native';
import { type StyleProp, StyleSheet, type ViewStyle } from 'react-native';
import { Text } from '../../Text/Text';
import { Gradient } from '../Gradient';

const getStyle = () =>
  StyleSheet.flatten(
    screen.getByTestId('gradient').props.style as StyleProp<ViewStyle>,
  );

describe('gradient', () => {
  it('fills with the colors in order', async () => {
    await render(
      <Gradient
        stops={['#c8472f', '#a8386f', '#6b3fa0']}
        testID="gradient"
      />,
    );

    expect(getStyle()?.backgroundImage).toBe(
      'linear-gradient(to bottom right, #c8472f, #a8386f, #6b3fa0)',
    );
  });

  it('stays readable where a gradient cannot be drawn', async () => {
    await render(
      <Gradient
        stops={['#c8472f', '#6b3fa0']}
        testID="gradient"
      />,
    );

    expect(getStyle()?.backgroundColor).toBe('#c8472f');
  });

  it('is laid out like a view and lets its content be read', async () => {
    await render(
      <Gradient
        borderRadius={24}
        padding={20}
        stops={['#c8472f', '#6b3fa0']}
        testID="gradient"
      >
        <Text title="Watch the sky" />
      </Gradient>,
    );

    expect(getStyle()).toMatchObject({ borderRadius: 24, padding: 20 });
    expect(screen.getByTestId('gradient').props.accessible).not.toBe(true);
    expect(screen.getByText('Watch the sky')).toBeTruthy();
  });
});
