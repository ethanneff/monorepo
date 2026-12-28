/// <reference types="node" />
import { describe, expect, it } from '@jest/globals';
import { execFileSync } from 'node:child_process';
import { contact } from '../contact';
import { privacy } from '../privacy';
import { terms } from '../terms';

describe('the terms and the privacy policy', () => {
  it('say in the app what legal/*.md says', () => {
    expect.assertions(1);

    expect(() =>
      execFileSync(
        process.execPath,
        [require.resolve('../generate.ts'), '--check'],
        { stdio: 'pipe' },
      ),
    ).not.toThrow();
  });

  it.each([
    ['terms', terms],
    ['privacy policy', privacy],
  ])('name the person and address of the button in the %s', (_name, page) => {
    expect.assertions(1);

    expect(page.sections.at(-1)?.blocks[0]).toContain(
      `${contact.name} at ${contact.email}.`,
    );
  });
});
