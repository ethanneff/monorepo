import { jest } from '@jest/globals';

type Item = {
  bytesSync: () => Uint8Array;
  copySync: (target: Item) => void;
  create: (options?: { idempotent?: boolean }) => void;
  delete: () => void;
  exists: boolean;
  extension: string;
  list: () => Item[];
  moveSync: (target: Item) => void;
  name: string;
  textSync: () => string;
  uri: string;
  writeSync: (text: string) => void;
};

const files = new Map<string, string>([['file:///phone/document', '']]);

const read = (uri: string): string => {
  const text = files.get(uri);

  if (text === undefined) {
    throw new Error(`${uri} does not exist`);
  }

  return text;
};

/** A file or folder of a made-up phone. Jest uses it in every test here. */
const makeItem = (...parts: (Item | string)[]): Item => {
  const uri = parts
    .map((part) => (typeof part === 'string' ? part : part.uri))
    .join('/');

  return {
    bytesSync: () => new TextEncoder().encode(read(uri)),
    copySync: (target) => {
      const folder = target.uri.slice(0, target.uri.lastIndexOf('/'));

      if (target.exists || !files.has(folder)) {
        throw new Error(`Cannot copy to ${target.uri}`);
      }

      files.set(target.uri, read(uri));
    },
    create: ({ idempotent = false } = {}) => {
      if (!idempotent && files.has(uri)) {
        throw new Error(`${uri} already exists`);
      }

      files.set(uri, '');
    },
    delete: () => {
      read(uri);

      for (const other of files.keys()) {
        if (other === uri || other.startsWith(`${uri}/`)) {
          files.delete(other);
        }
      }
    },
    get exists() {
      return files.has(uri);
    },
    extension: /\.\w+$/u.exec(uri)?.[0] ?? '',
    list: () =>
      files
        .keys()
        .filter((other) => other.startsWith(`${uri}/`))
        .map((other) => makeItem(other))
        .toArray(),
    moveSync: (target) => {
      makeItem(uri).copySync(target);
      files.delete(uri);
    },
    name: uri.slice(uri.lastIndexOf('/') + 1),
    textSync: () => read(uri),
    uri,
    writeSync: (text) => {
      files.set(uri, text);
    },
  };
};

export const Directory = jest.fn(makeItem);
export const File = jest.fn(makeItem);
export const Paths = {
  cache: makeItem('file:///phone/cache'),
  document: makeItem('file:///phone/document'),
};
