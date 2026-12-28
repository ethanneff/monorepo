import { useStretch } from '@/store/store';
import { CODE } from '@/testing/backend';
import { sendCode, signIn, signOut } from './account';

export const get = () => useStretch.getState();

export const enter = async (email: string) => {
  await sendCode(email);

  return signIn(email, CODE);
};

export const write = (note: string) => {
  const { actions } = get();
  const { id } = actions.openToday(true);

  actions.finish(id, { longer: 4, note });

  return id;
};

export const getNotes = () =>
  Object.values(get().entries)
    .map(({ note }) => note)
    .sort((a = '', b = '') => a.localeCompare(b));

/** Forgets the phone, but not the server. */
export const takeNewPhone = async () => {
  await signOut('remove');
  // The sign-in service says so once more, a moment later.
  await new Promise((resolve) => {
    setTimeout(resolve, 5);
  });
};
