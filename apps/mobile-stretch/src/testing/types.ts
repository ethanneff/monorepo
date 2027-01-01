export type ScenarioName =
  | 'clock'
  | 'day1'
  | 'day2'
  | 'day7'
  | 'day14'
  | 'day30'
  | 'minor'
  | 'missedWeek'
  | 'new'
  | 'realStore'
  | 'unverified'
  | 'updateOptional'
  | 'updateRequired'
  | 'year'
  | StandIn;

export type ScenarioOptions = {
  /** Moves the clock, by the calendar. */
  days?: number;
  hours?: number;
  /** Makes the picker choose the same on the same day, so pictures can be compared. */
  seed?: number;
  /** What the store says, on top of a day. */
  store?: StandIn;
};

/** What the stand-in store says about this person, or does to them. */
export type StandIn =
  | 'cancelled'
  | 'expired'
  | 'failing'
  | 'free'
  | 'grace'
  | 'hold'
  | 'offline'
  | 'pending'
  | 'plus'
  | 'refunded'
  | 'trial'
  | 'trialUsed';
