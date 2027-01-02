type Result = {
  data: unknown;
  error: null | { code?: string };
  status: number;
};

/** Says only what kind of failure it was. The database's own words can quote a note. */
export class AccountError extends Error {
  public readonly isOffline: boolean;

  public constructor(status: number, code = '') {
    super(`The account did not answer: ${status} ${code}`.trim());
    this.name = 'AccountError';
    this.isOffline = status === 0;
  }
}

/** What the database answered. Throws an `AccountError` when it refused. */
export const readAnswer = ({ data, error, status }: Result): unknown => {
  if (error) {
    throw new AccountError(status, error.code);
  }

  return data;
};
