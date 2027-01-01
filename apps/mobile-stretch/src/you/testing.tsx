import { act, render } from '@testing-library/react-native';
import { Fragment, type ReactElement } from 'react';
import { ConfirmBox } from '@/ui/ConfirmBox';

/** Lets answers that are already on their way arrive. */
export const settle = () =>
  act(
    () =>
      new Promise<void>((resolve) => {
        // Signing in and syncing take several turns.
        setTimeout(resolve, 30);
      }),
  );

export const show = async (screen: ReactElement): Promise<void> => {
  await render(
    <Fragment>
      {screen}
      <ConfirmBox />
    </Fragment>,
  );
  await settle();
};
