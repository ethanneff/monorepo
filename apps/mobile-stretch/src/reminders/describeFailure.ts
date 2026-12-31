/** The answer to a tap when the phone did not take a reminder. It differs each time. */
export const describeFailure = (tries: number): string => {
  const count = tries > 1 ? `, after ${tries} tries` : '';

  return `That didn’t work${count}. Restarting your phone, or closing and opening Oddquest, can help.`;
};
