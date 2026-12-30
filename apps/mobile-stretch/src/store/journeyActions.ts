export type JourneyActions = {
  /** Starts today, or tomorrow when today's challenge is already in use. */
  startJourney: (
    id: string,
    isPlus: boolean,
  ) => 'done' | 'missing' | 'needsPlus';
  /** Ends it early. Today's challenge stays, and starting it again goes on. */
  stopJourney: () => void;
};
