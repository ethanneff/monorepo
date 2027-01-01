import { afterEach, describe, expect, it } from '@jest/globals';
import { render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';
import { Text } from '../../Text/Text';
import { configureTheme } from '../../Theme/configureTheme';
import { Card } from '../Card';

describe('card', () => {
  afterEach(() => {
    configureTheme({});
  });

  it('uses the configured card color', async () => {
    configureTheme({ light: { card: '#fffdfa' } });
    await render(
      <Card>
        <Text title="Content" />
      </Card>,
    );

    expect(
      StyleSheet.flatten(screen.getByText('Content').parent?.props.style),
    ).toMatchObject({ backgroundColor: '#fffdfa' });
  });
});
