import { describe, expect, it, jest } from '@jest/globals';
import { render } from '@testing-library/react-native';
import { type HostInstance } from 'react-native';
import { View } from '../View';

describe('view', () => {
  it('hands its native view to a ref, for focus and measuring', async () => {
    const handleRef = jest.fn<(view: HostInstance | null) => void>();
    await render(<View ref={handleRef} />);

    expect(handleRef).toHaveBeenCalledWith(
      expect.objectContaining({ measureInWindow: expect.any(Function) }),
    );
  });
});
