import { now } from '@shared/time';
import { randomUUID } from 'expo-crypto';
import { createMMKV } from 'react-native-mmkv';
import { joinEntries } from '@/data/entries';
import { isSameRow, type Row as SentRow, toEntry, toRow } from '@/data/rows';
import { joinSettings } from '@/store/settings';
import { type Settings } from '@/store/types';
import { getSavedStore } from './memory';

type Body = Record<string, unknown>;

type Person = {
  codeSentAt?: number;
  id: string;
  isMember: boolean;
  profile?: { profile: Settings };
  rows: Record<string, Row>;
};

type Row = SentRow & { saved_at: string };

/** The code every made-up email holds. Any other one is refused. */
export const CODE = '123456';

const URL = 'https://backend.invalid';
const KEY = 'people';
const PAGE = 500;
const WAIT_MS = 500;
const CODE_LASTS_MS = 60 * 60 * 1000;

// Outlives the app and its data, as a server does.
const disk = createMMKV({ id: 'stretch-testing-backend' });

const read = (): Record<string, Person> =>
  JSON.parse(disk.getString(KEY) ?? '{}') as Record<string, Person>;

const change = <Result>(
  email: string,
  work: (person: Person) => Result,
): Result => {
  const people = read();

  people[email] ??= { id: randomUUID(), isMember: false, rows: {} };

  const person = people[email];
  const result = work(person);

  disk.set(KEY, JSON.stringify(people));

  return result;
};

const answer = (body: unknown, status = 200): Response =>
  // Older phones have no `Response.json`.
  // eslint-disable-next-line unicorn/prefer-response-static-json
  new Response(JSON.stringify(body), {
    headers: { 'content-type': 'application/json' },
    status,
  });

const refuse = (status: number, code: string): Response =>
  answer({ code, error_code: code, message: code, msg: code }, status);

const makeSession = (email: string, id: string) => ({
  access_token: `made.${encodeURIComponent(email)}.up`,
  expires_in: 10 * 365 * 24 * 60 * 60,
  refresh_token: 'made-up',
  token_type: 'bearer',
  user: { app_metadata: {}, aud: 'authenticated', email, id },
});

const verify = (email: string, code: string): Response =>
  change(email, (person) => {
    const isGood =
      code === CODE &&
      person.codeSentAt !== undefined &&
      now() - person.codeSentAt < CODE_LASTS_MS;

    if (!isGood) {
      return refuse(403, 'otp_expired');
    }

    person.codeSentAt = undefined;

    return answer(makeSession(email, person.id));
  });

/** What a deleted day loses. */
const said = {
  easier: null,
  finished_at: null,
  has_photo: false,
  journey_id: null,
};

/** What `stretch_push` does. `orders.test.ts` holds both to the same rules. */
const joinRows = (sent: Row, old: Row | undefined, savedAt: string): Row => {
  const row = toEntry({
    ...sent,
    ...(sent.deleted_at !== null && said),
  });
  const joined = joinEntries(row, old ? toEntry(old) : row);

  return old && isSameRow(joined, toEntry(old))
    ? old
    : { ...toRow(joined), saved_at: savedAt };
};

const save = (person: Person, { entries, profile }: Body): void => {
  const savedAt = new Date().toISOString();

  for (const sent of entries as Row[]) {
    const old = Object.hasOwn(person.rows, sent.id)
      ? person.rows[sent.id]
      : undefined;

    person.rows[sent.id] = joinRows(sent, old, savedAt);
  }

  if (profile) {
    person.profile = {
      profile: joinSettings(person.profile?.profile ?? {}, profile as Settings),
    };
  }
};

const getPlace = ({ id, saved_at: time }: Row): string => `${time} ${id}`;

const pull = (person: Person, body: Body): Row[] =>
  Object.values(person.rows)
    .filter(
      (row) =>
        body.after_time === '-infinity' ||
        getPlace(row) > `${String(body.after_time)} ${String(body.after_id)}`,
    )
    .sort((a, b) => (getPlace(a) < getPlace(b) ? -1 : 1))
    .slice(0, PAGE);

const leave = (person: Person): void => {
  // The login goes too, so signing in again makes a new one.
  person.id = randomUUID();
  person.isMember = false;
  person.profile = undefined;
  person.rows = {};
};

const askDatabase = (email: string, path: string, body: Body): Response =>
  change(email, (person) => {
    switch (path) {
      case '/functions/v1/delete-account': {
        leave(person);

        return answer({ deleted: true });
      }
      case '/rest/v1/rpc/has_app_access': {
        return answer(person.isMember);
      }
      case '/rest/v1/rpc/join_app': {
        person.isMember = true;

        return answer(true);
      }
      case '/rest/v1/rpc/stretch_pull': {
        return answer(pull(person, body));
      }
      case '/rest/v1/rpc/stretch_push': {
        if (!person.isMember) {
          return refuse(400, 'P0001');
        }

        save(person, body);

        return answer(null);
      }
      case '/rest/v1/stretch_profiles': {
        return answer(person.profile ? [person.profile] : []);
      }
      default: {
        return answer(null);
      }
    }
  });

const respond = (path: string, body: Body, token: string): Response => {
  const { email = '', token: code = '' } = body as Partial<
    Record<string, string>
  >;
  const [, owner = ''] = token.split('.', 2);

  if (path === '/auth/v1/otp') {
    change(email, (person) => {
      person.codeSentAt = now();
    });

    return answer({});
  }

  return path === '/auth/v1/verify'
    ? verify(email, code)
    : askDatabase(decodeURIComponent(owner), path, body);
};

/**
Answers the app's requests to the account server on the phone itself, so no walk
reaches the real one. It is offline whenever the stand-in store is.
*/
export const startBackend = (
  wait = WAIT_MS,
): { supabaseKey: string; supabaseUrl: string } => {
  const realFetch = globalThis.fetch;

  const send: typeof fetch = async (input, init) => {
    const url = input instanceof Request ? input.url : String(input);

    if (!url.startsWith(URL)) {
      return realFetch(input, init);
    }

    if (wait > 0) {
      await new Promise((resolve) => {
        setTimeout(resolve, wait);
      });
    }

    if (getSavedStore()?.state === 'offline') {
      throw new TypeError('Network request failed');
    }

    const [path] = url.slice(URL.length).split('?', 1);
    const text = typeof init?.body === 'string' ? init.body : '{}';
    const token = new Headers(init?.headers).get('authorization') ?? '';

    return respond(path, JSON.parse(text) as Body, token);
  };

  // The database client looks it up for every request.
  // eslint-disable-next-line unicorn/no-global-object-property-assignment
  globalThis.fetch = send;

  return { supabaseKey: 'made-up', supabaseUrl: URL };
};

/** Forgets every made-up account. */
export const clearBackend = (): void => {
  disk.remove(KEY);
};
