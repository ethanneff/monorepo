import { jest } from '@jest/globals';
import { type SupabaseClient } from '@supabase/supabase-js';

const answer: (...input: unknown[]) => Promise<{ error: unknown }> = () =>
  Promise.resolve({ error: null });

const query: (
  ...input: unknown[]
) => Promise<{ data: unknown; error: unknown }> = () =>
  Promise.resolve({ data: true, error: null });

export const verify: (
  ...input: unknown[]
) => Promise<{ data: { user: unknown }; error: unknown }> = () =>
  Promise.resolve({
    data: { user: { email: 'a@b.c', id: '1', role: 'x' } },
    error: null,
  });

export const fakeClient = () => {
  type AuthListener = (event: string, session: unknown) => void;
  const listeners: AuthListener[] = [];
  const unsubscribe = jest.fn();
  const auth = {
    onAuthStateChange: jest.fn((listener: AuthListener) => {
      listeners.push(listener);
      return { data: { subscription: { unsubscribe } } };
    }),
    signInWithOtp: jest.fn(answer),
    signOut: jest.fn(answer),
    startAutoRefresh: jest.fn(() => Promise.resolve()),
    stopAutoRefresh: jest.fn(() => Promise.resolve()),
    verifyOtp: jest.fn(verify),
  };
  const functions = {
    invoke: jest.fn(answer),
  };
  const rpc = jest.fn(query);
  const client = { auth, functions, rpc } as unknown as SupabaseClient;
  const emit = (session: unknown, event = 'SIGNED_IN') => {
    for (const listener of listeners) listener(event, session);
  };
  return { auth, client, emit, functions, rpc, unsubscribe };
};

export const settle = async () => {
  await new Promise((resolve) => {
    setTimeout(resolve, 5);
  });
};
