export type AnalyticsProvider = Linked & {
  /** Stops, and removes what ties this copy of the app to earlier events. */
  forget?: () => Result;
  /** Who events are counted for, account or not. Nobody after an opt-out. */
  getUserId?: () => Promise<string | undefined>;
  screen: (name: string) => Result;
  setEnabled: (enabled: boolean) => Result;
  track: (event: string, properties?: Properties) => Result;
};

export type AuthProvider = {
  deleteAccount: () => Promise<void>;
  onChange: (listener: (user: null | User) => void) => () => void;
  sendCode: (email: string) => Promise<void>;
  signOut: () => Promise<void>;
  verifyCode: (email: string, code: string) => Promise<User>;
};

export type EmailProvider = { send: (template: string) => Promise<void> };

export type ErrorsProvider = Linked & {
  capture: (error: Error, context?: Properties) => void;
  testCrash?: () => void;
};

/** Optional hooks that `createServices` calls as the app starts and users change. */
export type Linked = {
  identify?: (user: User) => Result;
  reset?: () => Result;
  start?: () => Result;
};

/** The names an app allows, so a typo fails type checking. */
export type Names = { email: string; entitlement: string; event: string };

export type OneTimeReminder = {
  /** The moment to show it, in milliseconds. Rejects unless it is in the future. */
  at: number;
  body: string;
  /**
  The same moment on a clock here. With it, the reminder comes when clocks show
  this, also after a flight to another time zone. That needs the module
  `modules/local-reminders` of Oddquest in the app. Without it, `at` counts.
  */
  clock?: { day: string; hour: number; minute: number };
  id: string;
  title: string;
};

export type Package = {
  /** The full price as a number. Show people `price`, which the store formats. */
  amount: number;
  currency: string;
  id: string;
  period: 'lifetime' | 'month' | 'other' | 'week' | 'year';
  price: string;
  title: string;
  /** Left out unless this person can surely still have the trial. */
  trialDays?: number;
};

export type Properties = Record<string, boolean | number | string>;

export type PurchasesProvider = Linked & {
  getPackages: () => Promise<Package[]>;
  /** `skipSaved` asks the server even when the phone has a recent copy. */
  getSubscription: (
    entitlement: string,
    options?: { skipSaved?: boolean },
  ) => Promise<Subscription>;
  hasAccess: (entitlement: string) => Promise<boolean>;
  /** Opens the store's page for changing or cancelling, or for changing the card. */
  manage: (page?: 'payment' | 'plans') => Promise<void>;
  /** Calls back when purchases may have changed. Returns a function that stops. */
  onChange: (listener: () => void) => () => void;
  /**
  `pending` waits for a bank, a parent, or cash. Say that it has started, not
  that it failed. `onChange` calls back once it goes through.
  */
  purchase: (
    packageId: string,
  ) => Promise<'cancelled' | 'pending' | 'purchased'>;
  restore: () => Promise<void>;
  /** Lets the store's own reports, such as renewals, reach the same person. */
  setAnalyticsId?: (id: null | string) => Promise<void>;
};

export type PushProvider = Linked & {
  register: () => Promise<'denied' | 'granted'>;
  unregister: () => Promise<void>;
};

export type Reminder = {
  body: string;
  hour: number;
  id: string;
  minute: number;
  title: string;
};

export type RemindersProvider = {
  cancel: (id: string) => Promise<void>;
  /** Cancels every reminder whose ID starts with the prefix. */
  cancelAll: (prefix: string) => Promise<void>;
  /**
  `granted` only when a reminder would really show. `unasked` means the phone will
  still show its prompt. Never prompts.
  */
  getPermission: () => Promise<'denied' | 'granted' | 'unasked'>;
  /**
  Calls back once with the ID of each reminder the person taps, including the
  tap that started the app. Returns a function that stops.
  */
  onOpen: (listener: (id: string) => void) => () => void;
  /**
  Makes the planned reminders whose ID starts with the prefix exactly these. What
  is planned already stays untouched, and nothing is cancelled before the new ones
  are in place, so closing the app halfway leaves no gap.
  */
  plan: (
    prefix: string,
    reminders: OneTimeReminder[],
  ) => Promise<'denied' | 'granted'>;
  setDaily: (reminder: Reminder) => Promise<'denied' | 'granted'>;
  setOnce: (reminder: OneTimeReminder) => Promise<'denied' | 'granted'>;
};

export type Services<N extends Names = Names> = {
  analytics: {
    /** For the next person on this phone. Off until `setEnabled(true)`. */
    forget: () => void;
    screen: (name: string) => void;
    setEnabled: (enabled: boolean) => void;
    track: (event: N['event'], properties?: Properties) => void;
  };
  auth: AuthProvider;
  email: { send: (template: N['email']) => Promise<void> };
  errors: {
    capture: (error: unknown, context?: Properties) => void;
    testCrash: () => void;
  };
  purchases: Omit<
    PurchasesProvider,
    'getSubscription' | 'hasAccess' | 'setAnalyticsId' | keyof Linked
  > & {
    getSubscription: (
      entitlement: N['entitlement'],
      options?: { skipSaved?: boolean },
    ) => Promise<Subscription>;
    hasAccess: (entitlement: N['entitlement']) => Promise<boolean>;
  };
  push: Omit<PushProvider, keyof Linked>;
  reminders: RemindersProvider;
  /** Starts every provider and returns a function that stops listening. */
  start: () => () => void;
  updates: Omit<UpdatesProvider, keyof Linked>;
};

export type ServicesConfig = {
  analytics?: AnalyticsProvider[];
  auth?: AuthProvider;
  email?: EmailProvider;
  errors?: ErrorsProvider[];
  purchases?: PurchasesProvider;
  push?: PushProvider;
  reminders?: RemindersProvider;
  updates?: UpdatesProvider;
};

export type Subscription = {
  /** When the server said this. Unchanged while the answer is a saved copy. */
  answeredAt?: number;
  /** When the trial or paid time ends or ended. Left out for lifetime access. */
  endsAt?: number;
  isActive: boolean;
  /** The store gave the money back. */
  isRefunded?: boolean;
  /**
  Can stay true for up to 3 days after `endsAt`, until the phone learns whether
  the trial became a paid plan. Check `endsAt` before saying how much is left.
  */
  isTrial: boolean;
  /** Left out when the package is no longer offered or can't be loaded. */
  packageId?: string;
  /**
  A renewal could not be paid, and the store may still try again. The person did
  not leave, though `willRenew` is false. `isActive` says whether access goes on.
  */
  paymentFailed?: boolean;
  willRenew: boolean;
};

export type UpdatesProvider = Linked & {
  apply: () => Promise<void>;
  /** An update marked `staged` is used the next time the app starts. */
  check: () => Promise<'none' | 'required' | 'staged'>;
};

export type User = { email?: string; id: string };

type Result = Promise<void> | void;
