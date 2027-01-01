import { describe, expect, it, jest } from '@jest/globals';
import '../client';

jest.mock('../../config', () => ({
  config: { supabaseKey: 'made-up', supabaseUrl: 'https://made-up.invalid' },
}));
// eslint-disable-next-line jest/valid-mock-module-path -- it can't read this package's exports
jest.mock('@shared/services/supabase', () => ({ createSupabase: jest.fn() }));

const { createSupabase } = jest.requireMock<{ createSupabase: jest.Mock }>(
  '@shared/services/supabase',
);

describe('the database client', () => {
  it('tells the server the app’s version with every request', () => {
    expect(createSupabase).toHaveBeenCalledWith(
      expect.objectContaining({
        headers: { 'x-app-platform': 'ios', 'x-app-version': '1.0.0' },
      }),
    );
  });
});
