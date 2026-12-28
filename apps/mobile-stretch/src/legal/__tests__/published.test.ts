/// <reference types="node" />
import { describe, expect, it } from '@jest/globals';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { privacy } from '../privacy';
import { terms } from '../terms';
import { type LegalPage } from '../types';

const toMarkdown = ({ sections, title, updated }: LegalPage): string =>
  [
    `# ${title}`,
    `Last updated ${updated}`,
    ...sections.flatMap((section) => [
      `## ${section.title}`,
      ...section.blocks.map((block) =>
        typeof block === 'string'
          ? block
          : block.map((item) => `- ${item}`).join('\n'),
      ),
    ]),
  ].join('\n\n');

const read = (name: string): string =>
  readFileSync(path.join(__dirname, '../../../legal', name), 'utf8').trim();

describe('the files to publish', () => {
  it.each([
    ['terms.md', terms],
    ['privacy.md', privacy],
  ])('%s says what the app says', (name, page) => {
    expect.assertions(1);

    expect(read(name)).toBe(toMarkdown(page));
  });
});
