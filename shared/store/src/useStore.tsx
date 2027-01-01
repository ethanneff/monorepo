import { isServer } from '@shared/utils';
import { merge } from 'lodash';
import { Appearance } from 'react-native';
import { create } from 'zustand';
import { createJSONStorage, devtools, persist } from 'zustand/middleware';
import { immer } from 'zustand/middleware/immer';
import { type StateCreator } from 'zustand/vanilla';
import { type Store } from './globals';
import { sliceApplication } from './slices/sliceApplication';
import { sliceAuth } from './slices/sliceAuth';
import { sliceSession } from './slices/sliceSession';
import { zustandStorage } from './storage';

const slices: StateCreator<Store> = (...api) => ({
  application: sliceApplication(...api),
  auth: sliceAuth(...api),
  session: sliceSession(...api),
});

export const useStore = create<Store>()(
  devtools(
    persist(immer(slices), {
      merge: (persisted, current) => merge({}, current, persisted),
      migrate: (persisted) => {
        const { application, ...rest } = persisted as Store;
        return {
          ...rest,
          application: { ...application, themePreference: application.theme },
        };
      },
      name: 'GlobalStore',
      partialize: (state) => ({
        application: state.application,
        auth: state.auth,
      }),
      storage: createJSONStorage(() => zustandStorage),
      version: 2,
    }),
  ),
);

const followPhone = () => {
  const { actions, themePreference } = useStore.getState().application;
  if (themePreference === 'system') actions.setThemePreference('system');
};

// A server has no phone to follow.
if (!isServer) {
  followPhone();
  Appearance.addChangeListener(followPhone);
}
