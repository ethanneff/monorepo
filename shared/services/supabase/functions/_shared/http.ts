export const fail = (status: number, error: string) =>
  Response.json({ error }, { status });

/** Reads a text field from an untrusted body, or '' when it isn't there. */
export const getText = (body: unknown, key: string) => {
  if (typeof body !== 'object' || body === null) return '';
  const value = new Map<string, unknown>(Object.entries(body)).get(key);
  return typeof value === 'string' ? value : '';
};
