import { CODE_LASTS_MS, DeletionError, type SentCode } from '@/data/account';
import { getProblem } from '@/data/problem';
import { contact } from '@/legal/contact';

export const CODE_LENGTH = 6;

/** Supabase sends one address a new code once a minute. */
export const RESEND_MS = 60 * 1000;

const DIGITS = new Set('0123456789');

/** The code in what was typed or pasted, such as "Your code: 123 456". */
export const readCode = (text: string): string =>
  Array.from({ length: text.length }, (_, index) => text[index])
    .filter((symbol) => DIGITS.has(symbol))
    .slice(0, CODE_LENGTH)
    .join('');

/** Catches a slip of the finger. Only the email itself proves an address. */
export const isEmail = (text: string): boolean => {
  const [name, place = '', ...rest] = text.split('@', 3);

  return (
    name !== '' &&
    rest.length === 0 &&
    !text.includes(' ') &&
    place.slice(1, -1).includes('.')
  );
};

export const NOT_AN_EMAIL =
  'That doesn’t look like an email address. Check it and try again.';

/** What went wrong and what to do. What was typed stays. */
export const explain = (
  error: unknown,
  sent: SentCode | undefined,
  now: number,
): string => {
  switch (getProblem(error)) {
    case 'address': {
      return NOT_AN_EMAIL;
    }
    case 'blocked': {
      return `This account can’t use Stretch. Write to ${contact.email} if you think that’s a mistake.`;
    }
    case 'code': {
      // The server says the same about a wrong code and an old one.
      return sent && now - sent.sentAt >= CODE_LASTS_MS
        ? 'That code is too old. Send a new one, and use it within an hour.'
        : 'That code doesn’t match. Check the newest email from us, or send a new code.';
    }
    case 'offline': {
      return 'You’re offline. Try again when you’re connected.';
    }
    case 'slow': {
      return 'That took too long. Check your connection, then try again.';
    }
    case 'wait': {
      return 'That was a lot of tries. Wait a minute, then try again.';
    }
    default: {
      return 'Something went wrong on our side. Try again in a moment.';
    }
  }
};

/** What is left after deleting failed. The phone's part comes last, so it is. */
export const explainDeletion = (error: unknown, now: number): string => {
  const { backup, cause } =
    error instanceof DeletionError
      ? error
      : ({ backup: 'kept', cause: error } as const);

  switch (backup) {
    case 'gone': {
      return 'Your backup is deleted, but your sign-in is not yet. Everything on this phone is still here. Try again to finish.';
    }
    case 'kept': {
      return `Nothing was deleted. ${explain(cause, undefined, now)}`;
    }
    default: {
      return `We can’t tell whether your backup was deleted. Everything on this phone is still here. ${explain(cause, undefined, now)}`;
    }
  }
};
