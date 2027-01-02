import { addDays, getDay } from '@shared/time';
import { useEffect, useState } from 'react';
import { Linking } from 'react-native';
import { signIn } from '@/data/account';
import { useDay } from '@/store/store';
import { travel } from './time';

const readNumber = (input: URLSearchParams, name: string): number =>
  Number(input.get(name) ?? 0);

/**
Makes up a person, for a development build only. `perfectday://test?days=12&hour=8`
is someone who did every block for 12 days, at 8 in the morning. `skip=3` leaves
out the last three days, and `night=9` adds Night bathroom on the ninth.
*/
const play = (link: string): void => {
  const input = new URLSearchParams(link.split('?', 2)[1]);
  const days = readNumber(input, 'days');
  const skip = readNumber(input, 'skip');
  const night = readNumber(input, 'night');
  const real = getDay(Date.now());
  const today = input.get('day') ?? real;
  const { actions } = useDay.getState();

  actions.forget();

  if (input.has('new')) {
    travel(today, readNumber(input, 'hour'));

    return;
  }

  travel(addDays(today, -days), 8);
  actions.begin('Sunny');

  for (let index = days; index > 0; index -= 1) {
    const day = addDays(today, -index);

    if (night > 0 && days - index === night) {
      travel(day, 12);
      actions.addLibraryBlock('night');
    }

    if (index > skip) {
      travel(day, 8);
      actions.tickAll('morning');
    }

    if (!(index > skip && Object.hasOwn(useDay.getState().blocks, 'night'))) {
      continue;
    }

    travel(day, 21);
    actions.tick('night-teeth');

    if (!input.has('weak')) {
      actions.tick('night-floss');
    }
  }

  travel(today, readNumber(input, 'hour'));
};

/** Signs in with a code that came without an email: `perfectday://sign-in?email=a@b.c&code=1`. */
const enter = async (link: string): Promise<void> => {
  const input = new URLSearchParams(link.split('?', 2)[1]);

  await signIn(input.get('email') ?? '', input.get('code') ?? '');
};

/** Listens for those links. The number changes with each, to draw all anew. */
export const useTestLinks = (): number => {
  const [run, setRun] = useState(0);

  useEffect(() => {
    const answer = async (url: string): Promise<void> => {
      if (url.startsWith('perfectday://test')) {
        play(url);
      } else if (url.startsWith('perfectday://sign-in')) {
        await enter(url);
      } else {
        return;
      }

      setRun((value) => value + 1);
    };
    const listener = Linking.addEventListener('url', ({ url }) => {
      void answer(url);
    });

    return () => {
      listener.remove();
    };
  }, []);

  return run;
};
