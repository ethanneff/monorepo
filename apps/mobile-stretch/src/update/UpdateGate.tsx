import { type ReactNode } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useUpdate } from './update';
import { UpdatePage } from './UpdatePage';

type Properties = { readonly children: ReactNode };

/** The app, unless this version may no longer open. `start` asks for it. */
export const UpdateGate = ({ children }: Properties) => {
  const { update } = useUpdate();

  return update?.status === 'required' ? (
    <SafeAreaProvider>
      <UpdatePage update={update} />
    </SafeAreaProvider>
  ) : (
    children
  );
};
