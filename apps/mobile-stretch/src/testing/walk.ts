import { jest } from '@jest/globals';
import { type AppStateStatus } from 'react-native';
import { connections, getApp, sent, wait } from './app';

/*
What a person does and sees, by what the screen says. `see` and the taps fail
with all the words that were on the screen instead.
*/

type Name = RegExp | string;

const roles = ['button', 'checkbox', 'radio', 'switch'] as const;

/** All the words on the screen, also those only a screen reader says. */
const read = (): string => {
  const { screen } = getApp().kit;
  const values = screen
    .queryAllByDisplayValue(/./u)
    .map(({ props }) => String(props.value ?? props.defaultValue));
  const labels = screen
    .queryAllByLabelText(/./u)
    .map(({ props }) => String(props.accessibilityLabel));
  const words = screen
    .queryAllByText(/./u)
    .map(({ children }) => children.map(String).join(''));

  return [...new Set([...words, ...labels, ...values])].join('\n');
};

const isThere = (words: Name): boolean =>
  typeof words === 'string' ? read().includes(words) : words.test(read());

const fail = (problem: string): never => {
  throw new Error(`${problem} The screen says:\n\n${read()}`);
};

export const see = (...all: Name[]): void => {
  for (const words of all) {
    if (!isThere(words)) fail(`"${String(words)}" is not on the screen.`);
  }
};

export const seeNo = (...all: Name[]): void => {
  for (const words of all) {
    if (isThere(words)) fail(`"${String(words)}" is on the screen.`);
  }
};

/** The challenge on the screen, as its card says it. */
export const readCard = (): string =>
  read()
    .split('\n')
    .find((line) => / \w+, \d+ minutes?$/u.test(line)) ??
  fail('There is no challenge.');

const find = (name: Name) => {
  const { screen } = getApp().kit;
  const found = roles.flatMap((role) => screen.queryAllByRole(role, { name }));
  const [target] = found;

  return found.length === 1
    ? {
        ...(target.props.accessibilityState as {
          checked?: boolean;
          disabled?: boolean;
        }),
        onClick: target.props.onClick as (event: object) => void,
      }
    : fail(`${found.length} things to tap are called "${String(name)}".`);
};

/** Whether a switch is on, or an answer is picked. */
export const isOn = (name: Name): boolean => find(name).checked === true;

const press = async (name: Name, times: number): Promise<void> => {
  const { disabled = false, onClick } = find(name);

  if (disabled) fail(`"${String(name)}" can't be tapped now.`);

  // `fireEvent.press` would wait for the server, which answers during `wait`.
  await getApp().kit.act(() => {
    for (let count = 0; count < times; count += 1) onClick({});
  });
  await wait();
};

/** Taps the one button, switch, or answer with each name, in this order. */
export const tap = async (...names: Name[]): Promise<void> => {
  for (const name of names) {
    // eslint-disable-next-line no-await-in-loop -- a person has one finger
    await press(name, 1);
  }
};

/** Taps twice before the screen can change. */
export const tapTwice = (name: Name): Promise<void> => press(name, 2);

export const openTab = (name: 'Memories' | 'Today' | 'You'): Promise<void> =>
  tap(new RegExp(`^${name}, tab`, 'u'));

export const type = async (label: string, text: string): Promise<void> => {
  const { fireEvent, screen } = getApp().kit;
  const field = screen.getByLabelText(label);

  if (field.type !== 'TextInput') fail(`"${label}" is not a field.`);

  await fireEvent.changeText(field, text);
  await wait();
};

/** What the app asks or says in a box over the screen. */
const getBox = () => {
  const { screen, within } = getApp().kit;
  const box = screen.container.queryAll((part) => part.type === 'Modal').at(0);

  return box ? within(box) : fail('Nothing is asked.');
};

export const readBox = (): string =>
  getBox()
    .getAllByText(/./u)
    .map(({ children }) => children.map(String).join(''))
    .join('\n');

export const answerBox = async (answer: string): Promise<void> => {
  const { fireEvent } = getApp().kit;

  await fireEvent.press(getBox().getByRole('button', { name: answer }));
  await wait(5000);
};

export const tapReminder = async (id: string): Promise<void> => {
  const { kit, tapReminder: open } = getApp();

  await kit.act(() => {
    open(id);
  });
  await wait();
};

/** Moves the clock while the app is closed. */
export const setTime = (time: string): void => {
  jest.setSystemTime(new Date(time));
};

/** Leaves the app open in a pocket until then. */
export const comeBackAt = async (time: string): Promise<void> => {
  const { fronts, kit } = getApp();
  const change = async (state: AppStateStatus): Promise<void> => {
    await kit.act(() => {
      for (const listener of fronts) listener(state);
    });
  };

  await change('background');
  setTime(time);
  await change('active');
  await wait(5000);
};

/** Turns the connection on or off while the app is open, for someone without a plan. */
export const setOnline = async (isConnected: boolean): Promise<void> => {
  const { kit, standIn } = getApp();

  await kit.act(() => {
    standIn.set(isConnected ? 'free' : 'offline');

    for (const listener of connections) listener({ isConnected });
  });
  await wait(5000);
};

/** Chooses a photo from the phone's own. */
export const choosePhoto = async (): Promise<void> => {
  const { File } = getApp().phone.files;
  const uri = 'file:///phone/holiday.jpg';
  const { launchImageLibraryAsync } =
    jest.requireMock<typeof import('expo-image-picker')>('expo-image-picker');

  new File(uri).writeSync('a picture');
  jest.mocked(launchImageLibraryAsync).mockResolvedValue({
    assets: [{ height: 1, uri, width: 1 }],
    canceled: false,
  });
  await tap('Choose a photo');
};

/** How often analytics counted something. */
export const countEvents = (event: string): number =>
  sent.events.filter(([name]) => name === event).length;

/** All that went to analytics and to the error reports, as text to search in. */
export const getSent = (): string =>
  JSON.stringify([
    sent.events,
    sent.errors.map((error) =>
      error instanceof Error
        ? [error.message, error.stack, String(error.cause)]
        : error,
    ),
  ]);
