// Fails when a release bundle holds a file that is only for testing. A bundle's
// source map lists every file in it, whatever minifying did to the names.
import { readFileSync } from 'node:fs';

const [map, name] = process.argv.slice(2);
const { sources } = JSON.parse(readFileSync(map, 'utf8'));
const files = sources.filter((file) => !file.includes('/node_modules/'));

// A file every bundle has, so a list that is empty or changed can't pass.
if (!files.some((file) => file.endsWith('/src/challenges/library/social.ts'))) {
  throw new Error(`The list of files in the ${name} has no app code in it`);
}

const found = files.filter((file) =>
  /\/(?:(?:check|testing|__\w+__)\/|(?:simulate|testing)\.\w+$)/u.test(file),
);

if (found.length > 0) {
  console.error(`The ${name} has test code in it:\n${found.join('\n')}`);
  process.exitCode = 1;
}
