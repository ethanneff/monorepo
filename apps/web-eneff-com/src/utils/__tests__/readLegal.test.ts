import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { getPolicyPoints, readLegal } from '../readLegal';

const { env } = process;
const blank = '[TO FILL IN: postal address]';

const terms = `# Terms of use

Last updated December 28, 2026

## Contact

Write to us:

- by email
- by post

${blank}
`;

describe('legal texts', () => {
  let folder = '';

  const write = (text: string) => {
    for (const name of ['privacy', 'terms']) {
      writeFileSync(
        path.join(folder, 'mobile-stretch/legal', `${name}.md`),
        text,
      );
    }
  };

  beforeEach(() => {
    folder = mkdtempSync(path.join(tmpdir(), 'legal-'));
    mkdirSync(path.join(folder, 'mobile-stretch/legal'), { recursive: true });
    jest.spyOn(process, 'cwd').mockReturnValue(path.join(folder, 'site'));
    write(terms);
  });

  afterEach(() => {
    jest.restoreAllMocks();
    process.env = env;
    rmSync(folder, { recursive: true });
  });

  it('keeps headings, paragraphs, and lists apart', () => {
    expect.assertions(1);

    expect(readLegal('terms')).toStrictEqual({
      sections: [
        {
          blocks: ['Write to us:', ['by email', 'by post'], blank],
          title: 'Contact',
        },
      ],
      title: 'Terms of use',
      updated: 'Last updated December 28, 2026',
    });
  });

  it('stops publishing while a blank is left', () => {
    expect.assertions(1);

    process.env = { ...env, NODE_ENV: 'production', VERCEL_ENV: 'production' };

    expect(() => readLegal('terms')).toThrow(
      'Fill in the [TO FILL IN] blank in apps/mobile-stretch/legal/terms.md',
    );
  });

  it('publishes once the blank is filled in', () => {
    expect.assertions(1);

    write(terms.replace(blank, '1 Main Street'));
    process.env = { ...env, NODE_ENV: 'production' };

    expect(readLegal('terms').sections[0].blocks.at(-1)).toBe('1 Main Street');
  });

  it('lets a preview show a blank', () => {
    expect.assertions(1);

    process.env = { ...env, NODE_ENV: 'production', VERCEL_ENV: 'preview' };

    expect(() => readLegal('terms')).not.toThrow();
  });

  it('stops when the policy no longer has the list', () => {
    expect.assertions(2);

    expect(getPolicyPoints('Contact')).toStrictEqual(['by email', 'by post']);
    expect(() => getPolicyPoints('What we store')).toThrow(
      'The privacy policy has no list under “What we store”.',
    );
  });
});
