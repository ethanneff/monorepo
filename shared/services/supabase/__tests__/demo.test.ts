/** @jest-environment @shared/services/testing/database-environment */
import { afterAll, beforeAll, describe, expect, it } from '@jest/globals';
import { type Database, openDatabase } from '../../src/testing/database';

const TRY = 'select public.take_demo_try() as is_allowed';

describe('tries of the demo account’s code', () => {
  let database: Database;

  beforeAll(async () => {
    database = await openDatabase();
  });

  afterAll(async () => {
    await database.close();
  });

  it('allows 20 an hour, and more once they are an hour old', async () => {
    expect.assertions(3);

    const answers: boolean[] = [];

    for (let index = 0; index < 21; index += 1) {
      const [{ is_allowed: isAllowed }] = await database.run<{
        is_allowed: boolean;
      }>(TRY);
      answers.push(isAllowed);
    }

    expect(answers.filter(Boolean)).toHaveLength(20);
    expect(answers.at(-1)).toBe(false);

    await database.run(
      "update public.demo_tries set tried_at = now() - interval '61 minutes'",
    );

    await expect(database.run(TRY)).resolves.toStrictEqual([
      { is_allowed: true },
    ]);
  });

  it('can be counted by the server only', async () => {
    expect.assertions(1);

    await expect(database.ask(undefined, TRY)).rejects.toThrow(
      'permission denied',
    );
  });
});
