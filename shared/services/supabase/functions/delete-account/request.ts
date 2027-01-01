export type Send = (url: string, init: RequestInit) => Promise<Response>;

const PATIENCE = 10_000;

/** Says only the status. A vendor's own words can hold a key or a person. */
export class VendorError extends Error {
  public constructor(status: number) {
    super(`The vendor answered ${status}`);
    this.name = 'VendorError';
  }
}

/** Rejects unless the vendor said yes, or one of the other statuses given. */
export const request = async (
  send: Send,
  url: string,
  init: RequestInit,
  accepted: number[] = [],
) => {
  const response = await send(url, {
    ...init,
    signal: AbortSignal.timeout(PATIENCE),
  });
  if (!response.ok && !accepted.includes(response.status)) {
    throw new VendorError(response.status);
  }
  return response;
};

export const toJson = (body: unknown, key: string): RequestInit => ({
  body: JSON.stringify(body),
  headers: {
    Authorization: `Bearer ${key}`,
    'Content-Type': 'application/json',
  },
  method: 'POST',
});
