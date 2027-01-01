/** What the server says to someone whose version is not the newest. */
export type Update = {
  /** The version people should have. */
  latest: string;
  /** `required` means that this version may no longer open. */
  status: 'optional' | 'required';
  storeUrl: string;
};
