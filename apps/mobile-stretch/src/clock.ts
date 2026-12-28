const clock = { offset: 0 };

export const now = (): number => Date.now() + clock.offset;

export const setClockOffset = (milliseconds: number): void => {
  clock.offset = milliseconds;
};
