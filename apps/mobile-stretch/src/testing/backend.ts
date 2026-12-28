import { randomUUID } from 'expo-crypto';
import { createMMKV } from 'react-native-mmkv';
import { now } from '@/clock';
import { getSavedStore } from './memory';

type Body = Record<string, unknown>;

type Person = {
  codeSentAt?: number;
  id: string;
  isMember: boolean;
  profile?: { profile: Body; updated_at: number };
  rows: Record<string, Row>;
};

type Row = Body & { id: string; saved_at: string; updated_at: number };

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

const isOpen = ({ status }: Row): boolean =>
  status === 'active' || status === 'swapped';

/** What a deleted memory loses. */
const said = {
  easier: null,
  finished_at: null,
  has_photo: false,
  journey_id: null,
  longer: null,
  note: null,
};

/** The rules of `stretch_push`, which the database tests check. */
const joinRows = (sent: Row, old: Row | undefined, savedAt: string): Row => {
  const isDeleted = (row: Row): boolean => typeof row.deleted_at === 'number';
  const row = { ...sent, ...(isDeleted(sent) && said), saved_at: savedAt };

  if (!old) {
    return row;
  }

  const isSame = isOpen(old) === isOpen(sent);
  const isNewer = isSame ? sent.updated_at > old.updated_at : isOpen(old);
  const [winner, other] = isNewer ? [row, old] : [old, row];

  if (isDeleted(winner) || isOpen(other)) {
    return isNewer
      ? { ...winner, updated_at: Math.max(sent.updated_at, old.updated_at) }
      : old;
  }

  const joined = {
    ...winner,
    longer: winner.longer ?? other.longer,
    note: winner.note ?? other.note,
  };
  const isChanged =
    isNewer || joined.longer !== old.longer || joined.note !== old.note;

  return isChanged ? { ...joined, saved_at: savedAt } : old;
};

const save = (person: Person, { entries, profile }: Body): void => {
  const savedAt = new Date().toISOString();

  for (const sent of entries as Row[]) {
    const old = Object.hasOwn(person.rows, sent.id)
      ? person.rows[sent.id]
      : undefined;

    person.rows[sent.id] = joinRows(sent, old, savedAt);
  }

  if (!profile) {
    return;
  }

  const { updatedAt, ...rest } = profile as Body & { updatedAt: number };

  if (!person.profile || updatedAt > person.profile.updated_at) {
    person.profile = { profile: rest, updated_at: updatedAt };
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
