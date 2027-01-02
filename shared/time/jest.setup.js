// The phone's time zone. A test that changes it takes a flight.
jest.mock('expo-localization', () => ({
  getCalendars: jest.fn(() => [
    { timeZone: new Intl.DateTimeFormat().resolvedOptions().timeZone },
  ]),
}));
