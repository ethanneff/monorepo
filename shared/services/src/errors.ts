/** The login is valid, but this person's access to this app was revoked. */
export class AccessDeniedError extends Error {
  public constructor() {
    super('This account no longer has access to this app');
    this.name = 'AccessDeniedError';
  }
}
