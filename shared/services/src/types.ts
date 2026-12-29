export type AnalyticsProvider = Linked & {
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

export type Package = { id: string; price: string; title: string };

export type Properties = Record<string, boolean | number | string>;

export type PurchasesProvider = Linked & {
  getPackages: () => Promise<Package[]>;
  hasAccess: (entitlement: string) => Promise<boolean>;
  purchase: (packageId: string) => Promise<'cancelled' | 'purchased'>;
  restore: () => Promise<void>;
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
  setDaily: (reminder: Reminder) => Promise<'denied' | 'granted'>;
};

export type Services<N extends Names = Names> = {
  analytics: {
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
  purchases: Omit<PurchasesProvider, 'hasAccess' | keyof Linked> & {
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

export type UpdatesProvider = Linked & {
  apply: () => Promise<void>;
  /** An update marked `staged` is used the next time the app starts. */
  check: () => Promise<'none' | 'required' | 'staged'>;
};

export type User = { email?: string; id: string };

type Result = Promise<void> | void;
