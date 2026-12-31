import { afterAll, afterEach, describe, expect, it, jest } from '@jest/globals';
import { waitFor } from '@testing-library/react-native';
import { selectUnsent } from '@/store/selectors';
import { supabase } from '@/testing/accountServices';
import { clearBackend } from '@/testing/backend';
import { useUpdate } from '@/update/update';
import { useStatus } from '../status';
import { syncNow } from '../sync';
import { enter, get, takeNewPhone, write } from '../testing';

jest.mock('../../services', () =>
  jest.requireActual('@/testing/accountServices'),
);
jest.mock('../client', () => jest.requireActual('@/testing/accountServices'));

describe('a required update', () => {
  afterEach(takeNewPhone);

  afterAll(async () => {
    await supabase.auth.stopAutoRefresh();
  });

  it('backs up by itself once the server takes it back', async () => {
    clearBackend();
    await syncNow();
    await enter('ann@example.com');
    useUpdate.setState({
      update: { latest: '2.0.0', status: 'required', storeUrl: '' },
    });
    write('From the locked one');
    // Signing in is reported a moment later, and starts a backup too.
    await new Promise((resolve) => {
      setTimeout(resolve, 100);
    });
    await syncNow();
    useStatus.setState({ syncedAt: undefined });

    expect(selectUnsent(get())).toHaveLength(1);

    useUpdate.setState({ update: undefined });
    // Sooner than the pause after a change, which would send it too.
    await waitFor(
      () => {
        expect(useStatus.getState().syncedAt).toBeDefined();
      },
      { timeout: 1000 },
    );

    expect(selectUnsent(get())).toHaveLength(0);
  });
});
