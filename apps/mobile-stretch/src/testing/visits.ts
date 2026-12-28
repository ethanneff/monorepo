import { wait } from './app';
import { CODE } from './backend';
import { tap, type } from './walk';

/** Goes from the question after Welcome to the offer. */
export const answerQuestions = (): Promise<void> =>
  tap(
    'Surprise me',
    'Continue',
    /^3 of 5/u,
    'Continue',
    'Show me',
    'Done it',
    /^3 of 5/u,
    'Save this minute',
    'Continue',
    'Not now',
  );

/** From the first screen of signing in, with the code from the email. */
export const enterCode = async (email: string): Promise<void> => {
  await type('Email address', email);
  await tap('Email me a code');
  await type('Code', CODE);
  await wait(10_000);
};
