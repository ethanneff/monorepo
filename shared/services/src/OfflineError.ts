/** The phone could not reach the server. Trying again later can work. */
export class OfflineError extends Error {
  public constructor(cause?: unknown) {
    super('No connection', { cause });
    this.name = 'OfflineError';
  }
}
