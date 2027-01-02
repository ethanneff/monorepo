import { configureTheme } from '@shared/components';
import { render, screen, userEvent } from '@testing-library/react-native';
import { Navigation } from '@/navigation';
import { fonts, palette } from '@/theme';

configureTheme(palette, { fonts });

/** Opens the app as the phone would, with what is saved. */
export const openApp = async (): Promise<void> => {
  await render(<Navigation />);
};

/** Presses a button by the words a screen reader says. */
export const press = async (
  name: RegExp | string,
  role: 'button' | 'radio' = 'button',
): Promise<void> => {
  await userEvent.setup().press(screen.getByRole(role, { name }));
};

export const tick = async (name: RegExp | string): Promise<void> => {
  await userEvent.setup().press(screen.getByRole('checkbox', { name }));
};

export const type = async (label: string, text: string): Promise<void> => {
  const user = userEvent.setup();
  const field = screen.getByLabelText(label);

  await user.clear(field);
  await user.type(field, text);
};
