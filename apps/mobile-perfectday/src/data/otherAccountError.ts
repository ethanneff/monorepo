/** This phone holds the days of another account, which must not mix. */
export class OtherAccountError extends Error {
  public constructor() {
    super('This phone holds the data of another account');
    this.name = 'OtherAccountError';
  }
}
