import { describe, expect, it } from '@jest/globals';
import { render, screen } from '@testing-library/react-native';
import { Text } from '../Text';

describe('text', () => {
  it("grows with the phone's text size", async () => {
    await render(<Text title="Hello" />);

    expect(screen.getByText('Hello').props.allowFontScaling).not.toBe(false);
  });
});
